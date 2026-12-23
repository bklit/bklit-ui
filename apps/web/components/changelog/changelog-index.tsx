"use client";

import { Icon } from "@bklitui/icons";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  type KeyboardEvent,
  type PointerEvent,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { siteContainerClassName } from "@/components/design/site-chrome";
import {
  CHANGELOG_PAGE_SIZE,
  changelogPageHref,
  formatChangelogDateShort,
  formatChangelogDay,
} from "@/lib/changelog-format";
import { cn } from "@/lib/utils";
import "./changelog.css";
import {
  ChangelogEmpty,
  ChangelogPager,
  ChangelogSearch,
  ChangelogTags,
  useChangelogSearch,
} from "./changelog-controls";
import { ChangelogCover } from "./changelog-cover";
import {
  type ChangelogPost,
  clamp,
  onViewportChange,
  useStage,
} from "./changelog-scene";
import {
  buildTimeline,
  drawScrubber,
  postAtLine,
  postAtRuler,
  RULER_HEIGHT,
  restingMotion,
} from "./changelog-scrubber";

type IndexedPost = ChangelogPost & { searchText: string };

const pagePattern = /\/page\/(\d+)$/;
const headerOf = (bar: HTMLElement) =>
  Number.parseFloat(getComputedStyle(bar).scrollMarginTop);

/**
 * The changelog: a scrubber over every post, the post it points at, and the
 * grid. At the top the scrubber is a line of release pace; as the page scrolls
 * it folds into a day ruler that brackets the posts on screen.
 */
export function ChangelogIndex({ posts }: { posts: IndexedPost[] }) {
  const count = posts.length;
  const pageCount = Math.ceil(count / CHANGELOG_PAGE_SIZE);
  // The URL owns the page, so back, reload and shared links all work.
  const page = Number(pagePattern.exec(usePathname())?.[1] ?? 1);
  const { query, setQuery, results } = useChangelogSearch(posts);
  const searching = results !== null;
  const offset = searching ? 0 : (page - 1) * CHANGELOG_PAGE_SIZE;
  const shown = results ?? posts.slice(offset, offset + CHANGELOG_PAGE_SIZE);
  const matches = useMemo(
    () => (results ? new Set(results.map((post) => post.slug)) : null),
    [results]
  );

  /** Post on stage. */
  const [active, setActive] = useState(offset);
  const [hover, setHover] = useState<number | null>(null);
  /** First and last grid cell on screen. */
  const [visible, setVisible] = useState<[number, number]>([0, 3]);
  /** The scrubber has become the ruler. */
  const [compact, setCompact] = useState(false);
  const post = posts[active] ?? posts[0];
  const hovered = compact && hover !== null ? (posts[hover] ?? null) : null;

  const timeline = useMemo(() => buildTimeline(posts), [posts]);
  const bar = useRef<HTMLDivElement>(null);
  const cells = useRef<(HTMLElement | null)[]>([]);
  const cursorLabel = useRef<HTMLDivElement>(null);
  const hoverLabel = useRef<HTMLDivElement>(null);
  /** Post to scroll to once its page has rendered. */
  const pending = useRef<number | null>(null);
  const motion = useRef(restingMotion(count - 1 - active));

  const { ref, wake } = useStage((frame) => {
    const drawn = drawScrubber(frame, motion.current, {
      timeline,
      reading: shown.slice(visible[0], visible[1] + 1),
      hovered,
      matches,
    });
    const place = (label: HTMLElement | null, x: number) => {
      if (label) {
        const left = clamp(
          x - label.offsetWidth / 2,
          0,
          Math.max(0, frame.w - label.offsetWidth)
        );
        label.style.transform = `translateX(${left}px)`;
      }
    };
    place(cursorLabel.current, drawn.cursor);
    if (cursorLabel.current) {
      cursorLabel.current.style.opacity = String(clamp(1 - drawn.p * 4));
    }
    if (hovered) {
      place(hoverLabel.current, drawn.focus);
    }
    return drawn.more;
  });

  // Scroll → morph progress, and which cells the bracket spans.
  const shownCount = shown.length;
  useEffect(
    () =>
      onViewportChange(() => {
        if (!bar.current) {
          return;
        }
        const box = bar.current.getBoundingClientRect();
        const travelled = headerOf(bar.current) - box.top;
        const morph = clamp(travelled / (box.height - 1 - RULER_HEIGHT));
        motion.current.morph = morph > 0.995 ? 1 : morph;
        setCompact(morph > 0.55);
        const inView: number[] = [];
        for (const [i, cell] of cells.current.slice(0, shownCount).entries()) {
          const rect = cell?.getBoundingClientRect();
          const middle = rect ? rect.top + rect.height / 2 : 0;
          if (middle > box.bottom && middle < innerHeight) {
            inView.push(i);
          }
        }
        const first = inView[0] ?? 0;
        const last = inView.at(-1) ?? Math.min(3, shownCount - 1);
        setVisible((now) =>
          now[0] === first && now[1] === last ? now : [first, last]
        );
        wake();
      }),
    [shownCount, wake]
  );

  /** On the line, the scrubber picks the post on stage. */
  const pick = (index: number, snap = true) => {
    motion.current.intro = false;
    if (snap) {
      motion.current.target = count - 1 - index;
    }
    setActive(index);
    wake();
  };

  const scrollToCell = (cell: number) => {
    const target = cells.current[cell];
    if (target && bar.current) {
      const top =
        scrollY +
        target.getBoundingClientRect().top -
        headerOf(bar.current) -
        RULER_HEIGHT;
      window.scrollTo({ top, behavior: "instant" });
    }
  };
  useLayoutEffect(() => {
    const index = pending.current;
    if (
      index !== null &&
      Math.floor(index / CHANGELOG_PAGE_SIZE) === page - 1
    ) {
      pending.current = null;
      scrollToCell(index - offset);
    }
  });

  const turnTo = (next: number, index: number, replace = false) => {
    pending.current = index;
    const method = replace ? "replaceState" : "pushState";
    window.history[method](null, "", changelogPageHref(next));
  };

  /** On the ruler, it moves the page. */
  const jump = (index: number) => {
    setHover(index);
    if (results) {
      scrollToCell(
        results.findIndex(({ slug }) => slug === posts[index]?.slug)
      );
      return;
    }
    const next = Math.floor(index / CHANGELOG_PAGE_SIZE) + 1;
    if (next === page) {
      scrollToCell(index - offset);
    } else {
      turnTo(next, index, true);
    }
  };

  // The best match takes the stage while searching.
  const best = results?.[0];
  useEffect(() => {
    if (best) {
      const index = posts.indexOf(best);
      motion.current.target = count - 1 - index;
      motion.current.intro = false;
      setActive(index);
    }
  }, [best, posts, count]);

  const scrub = (event: PointerEvent<HTMLElement>, pressed: boolean) => {
    const box = ref.current?.getBoundingClientRect();
    if (!box) {
      return;
    }
    const x = event.clientX - box.left;
    if (compact) {
      const index = postAtRuler(
        timeline,
        { x, fromBottom: box.bottom - event.clientY },
        box.width,
        matches
      );
      if (pressed) {
        jump(index);
      } else {
        setHover(index);
      }
    } else if (pressed) {
      const at = postAtLine(timeline, x, box.width);
      motion.current.target = at;
      pick(count - 1 - Math.round(at), false);
    }
  };

  const pool: ChangelogPost[] = results ?? posts;
  const place = post ? pool.indexOf(post) : -1;
  const step = (by: number) => {
    const next = pool[place + by];
    if (next) {
      pick(posts.findIndex((item) => item.slug === next.slug));
    }
  };

  if (!post) {
    return null;
  }
  return (
    <main className="changelog-rails flex-1 [--scrub:14rem] md:[--scrub:18rem]">
      <header
        className={cn(
          siteContainerClassName,
          "flex flex-col gap-5 pt-10 pb-4 md:flex-row md:items-end md:justify-between"
        )}
      >
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <h1 className="font-semibold text-[clamp(2.25rem,4vw,3.25rem)] leading-[1.05] tracking-tight">
            Changelog
          </h1>
          <p className="text-base text-muted-foreground lg:text-lg">
            {count} updates and counting
          </p>
        </div>
        <ChangelogSearch
          onQueryChange={(next) => {
            setQuery(next);
            setHover(null);
          }}
          query={query}
        />
      </header>

      {/* Keeps its full height and slides under the site header until only the
          ruler is left, so the morph never moves the page. */}
      <div
        className="sticky top-[calc(var(--site-header-height)+7rem-var(--scrub))] z-30 scroll-mt-(--site-header-height) border-b bg-sidebar"
        ref={bar}
      >
        <div className={siteContainerClassName}>
          <Scrubber
            index={compact ? (hover ?? offset + visible[0]) : active}
            motion={motion}
            onLeave={() => setHover(null)}
            onPick={compact ? jump : pick}
            onRelease={() => (compact ? setHover(null) : pick(active))}
            onScrub={scrub}
            posts={posts}
          >
            <canvas
              aria-hidden
              className="block h-(--scrub) w-full bg-sidebar text-foreground"
              ref={ref}
            />
            <div
              className="pointer-events-none absolute top-0 left-0 flex h-8 max-w-full items-center gap-2 whitespace-nowrap font-mono text-xs"
              ref={cursorLabel}
            >
              <span>{formatChangelogDay(post.date)}</span>
              <span className="text-muted-foreground">
                {timeline.curve.height(count - 1 - active).toFixed(1)} posts a
                week
              </span>
            </div>
            <div
              className={cn(
                "pointer-events-none absolute top-full left-0 mt-2 flex max-w-full items-baseline gap-2 truncate rounded-md border bg-popover px-2.5 py-1.5 text-sm shadow-md",
                !hovered && "invisible"
              )}
              ref={hoverLabel}
            >
              <span className="font-mono text-muted-foreground text-xs">
                {hovered ? formatChangelogDay(hovered.date) : null}
              </span>
              {hovered?.title}
            </div>
          </Scrubber>
        </div>
      </div>

      <div className={cn(siteContainerClassName, "@container")}>
        {shown.length > 0 ? (
          <>
            <Stage
              newest={place <= 0}
              oldest={place >= pool.length - 1}
              onStep={step}
              post={post}
            />
            <div className="mx-(--bleed-out) grid @min-[44rem]:grid-cols-2 @min-[60rem]:grid-cols-4 gap-px bg-border">
              {shown.map((item, i) => (
                <PostCard
                  key={item.slug}
                  onHover={(over) =>
                    setHover(over ? posts.indexOf(item) : null)
                  }
                  post={item}
                  ref={(cell) => {
                    cells.current[i] = cell;
                  }}
                />
              ))}
              <Fillers count={shown.length} />
            </div>
          </>
        ) : (
          <ChangelogEmpty onClear={() => setQuery("")} query={query} />
        )}
        <div className="mx-(--bleed-out) border-t px-(--bleed)">
          {searching ? (
            <p
              aria-live="polite"
              className="py-6 text-muted-foreground text-sm"
            >
              {results.length} of {count} updates
            </p>
          ) : (
            <ChangelogPager
              count={pageCount}
              onTurn={(next) => {
                setHover(null);
                turnTo(next, (next - 1) * CHANGELOG_PAGE_SIZE);
              }}
              page={page}
            />
          )}
        </div>
      </div>
    </main>
  );
}

/** Where a key takes the scrubber; undefined for keys it ignores. */
function keyTarget(key: string, index: number, last: number) {
  const targets: Record<string, number> = {
    ArrowRight: index - 1,
    ArrowUp: index - 1,
    ArrowLeft: index + 1,
    ArrowDown: index + 1,
    PageUp: index - 5,
    PageDown: index + 5,
    Home: last,
    End: 0,
  };
  const target = targets[key];
  return target === undefined ? undefined : clamp(target, 0, last);
}

/** Slider semantics and pointer capture. Its value counts oldest → newest. */
function Scrubber({
  posts,
  index,
  motion,
  onPick,
  onScrub,
  onRelease,
  onLeave,
  children,
}: {
  posts: ChangelogPost[];
  index: number;
  motion: RefObject<{ dragging: boolean }>;
  onPick: (index: number) => void;
  onScrub: (event: PointerEvent<HTMLElement>, pressed: boolean) => void;
  onRelease: () => void;
  onLeave: () => void;
  children: React.ReactNode;
}) {
  const post = posts[index];
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    event.currentTarget.style.outline = "";
    const target = keyTarget(event.key, index, posts.length - 1);
    if (target !== undefined) {
      event.preventDefault();
      onPick(target);
    }
  };
  return (
    <div
      aria-label="Scrub through posts"
      aria-valuemax={posts.length}
      aria-valuemin={1}
      aria-valuenow={posts.length - index}
      aria-valuetext={
        post
          ? `${post.title}, ${formatChangelogDateShort(post.date)}`
          : undefined
      }
      className="relative cursor-ew-resize touch-pan-y select-none"
      onBlur={(event) => {
        event.currentTarget.style.outline = "";
        onLeave();
      }}
      onKeyDown={onKeyDown}
      onLostPointerCapture={() => {
        motion.current.dragging = false;
        onRelease();
      }}
      onPointerDown={(event) => {
        if (event.button !== 0) {
          return;
        }
        // The browser's own drag would cancel the pointer. The focus ring is
        // for keyboards, so it hides until the next key or blur.
        event.preventDefault();
        event.currentTarget.style.outline = "none";
        event.currentTarget.focus({ preventScroll: true });
        event.currentTarget.setPointerCapture(event.pointerId);
        motion.current.dragging = true;
        onScrub(event, true);
      }}
      onPointerLeave={() => {
        if (!motion.current.dragging) {
          onLeave();
        }
      }}
      onPointerMove={(event) => onScrub(event, motion.current.dragging)}
      role="slider"
      tabIndex={0}
    >
      {children}
    </div>
  );
}

const stepButton =
  "inline-flex size-11 items-center justify-center rounded-md border text-muted-foreground transition-[color,transform] duration-150 enabled:hover:text-foreground enabled:active:scale-[0.97] disabled:opacity-35";

/** The post the scrubber points at. */
function Stage({
  post,
  onStep,
  oldest,
  newest,
}: {
  post: ChangelogPost;
  onStep: (by: number) => void;
  oldest: boolean;
  newest: boolean;
}) {
  return (
    <article className="group mx-(--bleed-out) grid border-b lg:grid-cols-[1.35fr_1fr]">
      <Link
        aria-hidden
        className="block border-b lg:border-r lg:border-b-0"
        href={post.url}
        tabIndex={-1}
      >
        <ChangelogCover
          className="mx-auto max-w-xl px-4 py-2"
          post={post}
          wide
        />
      </Link>
      <div className="flex min-h-72 flex-col items-start gap-4 px-4 py-6 lg:p-8">
        <time
          className="font-mono text-muted-foreground text-xs"
          dateTime={post.date}
        >
          {formatChangelogDateShort(post.date)}
        </time>
        <h2 className="text-balance font-semibold text-3xl leading-[1.12] tracking-tight xl:text-4xl">
          <Link className="underline-offset-4 hover:underline" href={post.url}>
            {post.title}
          </Link>
        </h2>
        <p className="max-w-md text-pretty text-lg text-muted-foreground leading-normal">
          {post.description}
        </p>
        <ChangelogTags max={4} tags={post.tags} />
        <div className="mt-auto flex w-full items-center justify-between pt-4">
          <Link
            className="inline-flex min-h-11 items-center gap-1.5 font-medium text-sm underline-offset-4 hover:underline"
            href={post.url}
          >
            Read post<span className="sr-only">: {post.title}</span>
            <Icon className="size-4" name="IconArrowRight" />
          </Link>
          <span className="flex gap-2">
            <button
              aria-label="Older post"
              className={stepButton}
              disabled={oldest}
              onClick={() => onStep(1)}
              type="button"
            >
              <Icon className="size-4" name="IconChevronLeft" />
            </button>
            <button
              aria-label="Newer post"
              className={stepButton}
              disabled={newest}
              onClick={() => onStep(-1)}
              type="button"
            >
              <Icon className="size-4" name="IconChevronRight" />
            </button>
          </span>
        </div>
      </div>
    </article>
  );
}

function PostCard({
  post,
  onHover,
  ref,
}: {
  post: ChangelogPost;
  onHover: (over: boolean) => void;
  ref: (cell: HTMLAnchorElement | null) => void;
}) {
  return (
    <Link
      className="group flex min-w-0 flex-col bg-sidebar px-(--bleed) py-6 transition-colors hover:bg-background focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2"
      href={post.url}
      onMouseEnter={() => onHover(true)}
      onMouseLeave={() => onHover(false)}
      ref={ref}
    >
      <span className="flex items-center justify-between font-mono text-muted-foreground text-xs">
        <time dateTime={post.date}>{formatChangelogDateShort(post.date)}</time>
        <Icon
          className="group-hover:text-foreground motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5"
          name="IconArrowUpRight"
          size={18}
        />
      </span>
      <ChangelogCover className="mx-auto my-6 w-full max-w-56" post={post} />
      <h2 className="text-balance font-medium @min-[70rem]:text-2xl text-xl leading-tight tracking-tight">
        {post.title}
      </h2>
      <p className="mt-2 mb-5 max-w-xs text-pretty text-muted-foreground text-sm leading-relaxed">
        {post.description}
      </p>
      <div className="mt-auto">
        <ChangelogTags tags={post.tags} />
      </div>
    </Link>
  );
}

/** Blank cells that finish the last row at two and at four columns. */
function Fillers({ count }: { count: number }) {
  const missing = (4 - (count % 4)) % 4;
  return Array.from({ length: missing }, (_, i) => (
    <span
      aria-hidden
      className={cn(
        "@max-[44rem]:hidden bg-sidebar",
        // Two columns need a filler only after an odd count.
        (i > 0 || count % 2 === 0) && "@max-[60rem]:hidden"
      )}
      key={i}
    />
  ));
}

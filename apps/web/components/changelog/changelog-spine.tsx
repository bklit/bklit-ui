"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  type MouseEvent,
  type RefObject,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import {
  type ChangelogPost,
  clamp,
  dayOf,
  type Frame,
  mix,
  onViewportChange,
  useStage,
} from "./changelog-scene";

const STRANDS = 9;
/** Pixels a strand swings out from the thread. */
const SWING = 40;
/** Pixels between this post's knots, on a tall enough screen. */
const PITCH = 94;
/** Radians the strands turn per section read. */
const TWIST = 0.4;
/** Below this width there is only room for the thread, without labels. */
const SLIM = 90;

interface Knot {
  key: string;
  label: string;
  kind: "post" | "intro" | "section";
  /** Other posts only. */
  url?: string;
  /** How far the strands below it swing, 0–1. */
  weight: number;
}

/** The stretch of the thread that belongs to this post. */
interface Span {
  first: number;
  last: number;
}

/**
 * Knot → y. This post's knots keep an even, readable pitch; the rest of the
 * thread compresses into both ends.
 */
function placeKnot(i: number, { first, last }: Span, focus: number, h: number) {
  const span = last + 1 - first;
  const pitch = Math.min(PITCH + 14, (h * 0.58) / span);
  const start = mix(
    h * 0.24,
    h * 0.74 - span * pitch,
    clamp((focus - first) / span)
  );
  if (i >= first && i <= last + 1) {
    return start + (i - first) * pitch;
  }
  const above = i < first;
  const edge = above ? start : start + span * pitch;
  const distance = above ? first - i : i - last - 1;
  const room = above ? edge - 12 : h - edge - 12;
  const reach = room * (1 - Math.exp((-distance * pitch * 0.8) / room));
  return above ? edge - reach : edge + reach;
}

function drawThread(
  { ctx, w, h, ink, accent }: Frame,
  knots: Knot[],
  span: Span,
  focus: number
) {
  const slim = w < SLIM;
  const centre = slim ? w / 2 : 52;
  const strands = slim ? 7 : STRANDS;
  const swing = slim ? 14 : SWING;
  for (const [i, knot] of knots.slice(0, -1).entries()) {
    const top = placeKnot(i, span, focus, h);
    const length = placeKnot(i + 1, span, focus, h) - top;
    if (length < 1.5) {
      continue;
    }
    const mine = i >= span.first && i <= span.last;
    const reach =
      Math.min(1, knot.weight) * Math.min(1, length / (PITCH * 0.8)) * swing;
    const strand = (lane: number, to = 1) => {
      const side = Math.sin(lane * 2.7 + focus * TWIST + i * 0.9);
      ctx.beginPath();
      for (let k = 0; k <= 18; k++) {
        const t = (k / 18) * to;
        ctx.lineTo(
          centre + reach * Math.sin(Math.PI * t) ** 1.6 * side,
          top + length * t
        );
      }
      ctx.stroke();
    };
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1;
    ctx.globalAlpha = mine ? 0.42 : 0.15;
    for (let k = 0; k < strands; k++) {
      strand((k / (strands - 1)) * 2 - 1);
    }
    // One strand fills in as its section is read.
    const read = clamp(focus - i);
    if (mine && read > 0) {
      ctx.strokeStyle = accent;
      ctx.globalAlpha = 1;
      ctx.lineWidth = 1.6;
      strand(0.55, read);
    }
  }
  ctx.lineWidth = 1;
}

function knotRadius(knot: Knot, i: number, { first, last }: Span) {
  if (knot.kind === "intro") {
    return 5;
  }
  if (knot.kind === "section") {
    return 4;
  }
  return i === first - 1 || i === last + 1 ? 3 : 1.6;
}

function drawKnots(
  { ctx, w, h, ink, accent, bg }: Frame,
  knots: Knot[],
  span: Span,
  focus: number
) {
  const centre = w < SLIM ? w / 2 : 52;
  for (const [i, knot] of knots.entries()) {
    const y = placeKnot(i, span, focus, h);
    const mine = knot.kind !== "post";
    const read = mine && i <= focus + 0.02;
    const radius = knotRadius(knot, i, span);
    ctx.globalAlpha = 1;
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(centre, y, radius + 1.5, 0, 7);
    ctx.fill();
    ctx.strokeStyle = read ? accent : ink;
    ctx.globalAlpha = mine ? 1 : 0.4;
    ctx.beginPath();
    ctx.arc(centre, y, radius, 0, 7);
    ctx.stroke();
    if (read) {
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(centre, y, 2, 0, 7);
      ctx.fill();
    }
  }
}

/** The post's `##` headings, read from the rendered body. */
function useHeadings(prose: RefObject<HTMLElement | null>) {
  const [headings, setHeadings] = useState<
    { element: HTMLElement; text: string }[]
  >([]);
  useEffect(() => {
    const found = prose.current?.querySelectorAll<HTMLElement>("h2") ?? [];
    setHeadings(
      [...found].map((element) => ({
        element,
        text: element.textContent ?? "",
      }))
    );
  }, [prose]);
  return headings;
}

/**
 * The whole changelog as one thread, newest at the top. This post is the
 * stretch that has unfolded into its headings; it fills in as you read, and
 * leads into the next older post.
 */
export function ChangelogSpine({
  posts,
  index,
  article,
  prose,
}: {
  posts: ChangelogPost[];
  /** This post's place in `posts`. */
  index: number;
  article: RefObject<HTMLElement | null>;
  prose: RefObject<HTMLElement | null>;
}) {
  const router = useRouter();
  const headings = useHeadings(prose);
  const labels = useRef<(HTMLElement | null)[]>([]);
  /** Reading position, in fractional knots. */
  const focus = useRef(index);
  const [reading, setReading] = useState(index);

  const knots = useMemo<Knot[]>(() => {
    const thread = posts.map((post, i): Knot => {
      const older = posts[i + 1];
      const wait = older ? dayOf(post.date) - dayOf(older.date) : 0;
      return {
        key: post.slug,
        label: post.title,
        kind: "post",
        url: post.url,
        weight: 0.28 + 0.2 * Math.sqrt(wait),
      };
    });
    return [
      ...thread.slice(0, index),
      { key: "intro", label: "Intro", kind: "intro", weight: 1 },
      ...headings.map(
        ({ text }, i): Knot => ({
          key: `${i}-${text}`,
          label: text,
          kind: "section",
          weight: 1,
        })
      ),
      ...thread.slice(index + 1),
    ];
  }, [posts, index, headings]);
  const last = index + headings.length;
  const span = { first: index, last };

  const { ref, wake } = useStage((frame) => {
    drawThread(frame, knots, span, focus.current);
    drawKnots(frame, knots, span, focus.current);
    for (const [i, label] of labels.current.entries()) {
      if (label) {
        const y = placeKnot(i, span, focus.current, frame.h);
        label.style.transform = `translateY(${y}px) translateY(-50%)`;
      }
    }
    return false;
  });

  useEffect(
    () =>
      onViewportChange(() => {
        if (!article.current) {
          return;
        }
        const box = article.current.getBoundingClientRect();
        const header = 64;
        // The reading line drifts from the title to about a third down, and
        // the last section ends there.
        const end = innerHeight * 0.36;
        const range = Math.max(1, box.height + header - end);
        const line = mix(header + 60, end, clamp((header - box.top) / range));
        const stops = [
          box.top,
          ...headings.map(({ element }) => element.getBoundingClientRect().top),
          box.bottom,
        ];
        let next = index;
        for (const [i, top] of stops.slice(0, -1).entries()) {
          const bottom = stops[i + 1] ?? top;
          if (line >= top) {
            next = index + i + clamp((line - top) / Math.max(1, bottom - top));
          }
        }
        focus.current = next;
        setReading(Math.min(last, Math.floor(next + 0.02)));
        wake();
      }),
    [article, headings, index, last, wake]
  );

  const scrollToKnot = (i: number) => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const behavior = still ? "instant" : "smooth";
    if (i === index) {
      window.scrollTo({ top: 0, behavior });
    } else {
      headings[i - index - 1]?.element.scrollIntoView({ behavior });
    }
  };

  /** A pointer shortcut to the unlabelled knots; every post is on the index. */
  const openNearest = (event: MouseEvent<HTMLCanvasElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const y = event.clientY - box.top;
    let nearest = 0;
    let distance = Number.POSITIVE_INFINITY;
    for (const i of knots.keys()) {
      const gap = Math.abs(placeKnot(i, span, focus.current, box.height) - y);
      if (gap < distance) {
        distance = gap;
        nearest = i;
      }
    }
    if (distance > 14) {
      return;
    }
    const url = knots[nearest]?.url;
    if (url) {
      router.push(url);
    } else {
      scrollToKnot(nearest);
    }
  };

  return (
    <nav
      aria-label="On this post"
      className="sticky top-(--site-header-height) h-[calc(100dvh-var(--site-header-height))] overflow-hidden"
    >
      <canvas
        aria-hidden
        className="block size-full cursor-pointer bg-sidebar text-foreground"
        onClick={openNearest}
        ref={ref}
      />
      <div className="pointer-events-none absolute inset-y-0 right-3 left-28 max-md:hidden">
        {knots.map((knot, i) => {
          const neighbour = i === index - 1 || i === last + 1;
          if (knot.kind === "post" && !neighbour) {
            return null;
          }
          return (
            <KnotLabel
              current={i === reading}
              direction={i < index ? "Newer" : "Older"}
              key={knot.key}
              knot={knot}
              onSelect={() => scrollToKnot(i)}
              ref={(label) => {
                labels.current[i] = label;
              }}
            />
          );
        })}
      </div>
    </nav>
  );
}

const labelClassName =
  "pointer-events-auto absolute top-0 left-0 min-h-6 w-full text-left text-[13px] leading-snug transition-colors hover:text-foreground";

function KnotLabel({
  knot,
  current,
  direction,
  onSelect,
  ref,
}: {
  knot: Knot;
  current: boolean;
  direction: string;
  onSelect: () => void;
  ref: (label: HTMLElement | null) => void;
}) {
  if (knot.url) {
    return (
      <Link
        className={cn(labelClassName, "text-muted-foreground/70")}
        href={knot.url}
        ref={ref}
      >
        <span className="block font-mono text-[11px]">{direction}</span>
        <span className="line-clamp-2">{knot.label}</span>
      </Link>
    );
  }
  return (
    <button
      aria-current={current ? "location" : undefined}
      className={cn(
        labelClassName,
        current ? "text-foreground" : "text-muted-foreground"
      )}
      onClick={onSelect}
      ref={ref}
      type="button"
    >
      <span className="line-clamp-2">{knot.label}</span>
    </button>
  );
}

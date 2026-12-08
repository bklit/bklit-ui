"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ChoiceControl } from "../../regression/lab-controls";

export interface ReviewRoute {
  path: string;
  label: string;
}

export interface ReviewGroup {
  title: string;
  routes: ReviewRoute[];
}

/** path → the og:image URL that was confirmed (a new image un-confirms). */
type Confirmed = Record<string, string>;

const STORAGE_KEY = "bklit:og-review";
const DEFAULT_IMAGE = "/opengraph-image.png";
const OG_IMAGE = /<meta[^>]+property="og:image"[^>]+content="([^"]+)"/;
const AMP = /&amp;/g;
/** OG captures run in one headless browser; don't queue the whole page at once. */
const MAX_CONCURRENT = 3;

const FILTERS = [
  { value: "all", label: "All" },
  { value: "todo", label: "Unconfirmed" },
  { value: "default", label: "Default image" },
] as const;
type Filter = (typeof FILTERS)[number]["value"];

/** Tiny semaphore so cards load a few at a time as they scroll in. */
let active = 0;
const waiting: (() => void)[] = [];
async function withSlot<T>(task: () => Promise<T>): Promise<T> {
  if (active >= MAX_CONCURRENT) {
    await new Promise<void>((resolve) => waiting.push(resolve));
  }
  active++;
  try {
    return await task();
  } finally {
    active--;
    waiting.shift()?.();
  }
}

/** The og:image the route's HTML advertises, as a same-origin path. */
async function readOgImage(path: string): Promise<string | null> {
  const res = await fetch(path);
  if (!res.ok) {
    throw new Error(`${res.status}`);
  }
  const match = OG_IMAGE.exec(await res.text());
  if (!match?.[1]) {
    return null;
  }
  const url = new URL(match[1].replace(AMP, "&"), window.location.origin);
  return `${url.pathname}${url.search}`;
}

function loadImage(src: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("image failed"));
    img.src = src;
  });
}

type CardState =
  | { status: "idle" | "loading" }
  | { status: "ready"; image: string | null; src: string | null }
  | { status: "error"; message: string };

function ReviewCard({
  route,
  confirmedImage,
  onConfirm,
  onImage,
}: {
  route: ReviewRoute;
  confirmedImage: string | undefined;
  onConfirm: (path: string, image: string | null) => void;
  onImage: (path: string, image: string | null) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [nonce, setNonce] = useState(0);
  const [state, setState] = useState<CardState>({ status: "idle" });

  useEffect(() => {
    const node = ref.current;
    if (!node) {
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: "400px" }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible) {
      return;
    }
    let cancelled = false;
    setState({ status: "loading" });
    withSlot(async () => {
      const image = await readOgImage(route.path);
      if (!image) {
        return { image: null, src: null };
      }
      const sep = image.includes("?") ? "&" : "?";
      const src = nonce > 0 ? `${image}${sep}r=${nonce}` : image;
      await loadImage(src);
      return { image, src };
    })
      .then(({ image, src }) => {
        if (!cancelled) {
          setState({ status: "ready", image, src });
          onImage(route.path, image);
        }
      })
      .catch((error: Error) => {
        if (!cancelled) {
          setState({ status: "error", message: error.message });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [visible, nonce, route.path, onImage]);

  const image = state.status === "ready" ? state.image : null;
  const confirmed =
    state.status === "ready" && confirmedImage !== undefined
      ? confirmedImage === (image ?? "")
      : false;
  const isDefault = image === DEFAULT_IMAGE;

  return (
    <div
      className={cn(
        "flex flex-col gap-2 rounded-xl border p-2 transition-colors",
        confirmed && "border-emerald-500/50 bg-emerald-500/5"
      )}
      ref={ref}
    >
      <a
        className="relative block aspect-[1200/630] overflow-hidden rounded-lg bg-muted"
        href={image ?? route.path}
        rel="noopener"
        target="_blank"
      >
        {state.status === "ready" && state.src ? (
          // biome-ignore lint/performance/noImgElement: dev lab, raw capture output
          <img
            alt={`Social card for ${route.path}`}
            className="size-full object-cover"
            height={630}
            src={state.src}
            width={1200}
          />
        ) : (
          <div className="flex size-full items-center justify-center text-muted-foreground text-xs">
            {state.status === "error" && `Failed (${state.message})`}
            {state.status === "ready" && "No og:image"}
            {(state.status === "loading" || state.status === "idle") &&
              "Rendering…"}
          </div>
        )}
      </a>
      <div className="flex items-start justify-between gap-2 px-1">
        <div className="flex min-w-0 flex-col">
          <span className="truncate font-medium text-sm">{route.label}</span>
          <a
            className="truncate font-mono text-[11px] text-muted-foreground hover:text-foreground"
            href={route.path}
            rel="noopener"
            target="_blank"
          >
            {route.path}
          </a>
          {image ? (
            <span
              className={cn(
                "truncate font-mono text-[11px]",
                isDefault ? "text-amber-500" : "text-muted-foreground/70"
              )}
            >
              {isDefault ? "default image" : image}
            </span>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button
            onClick={() => setNonce(Date.now())}
            size="sm"
            variant="ghost"
          >
            Reload
          </Button>
          <Button
            aria-pressed={confirmed}
            disabled={state.status !== "ready"}
            onClick={() =>
              onConfirm(route.path, confirmed ? null : (image ?? ""))
            }
            size="sm"
            variant={confirmed ? "default" : "outline"}
          >
            {confirmed ? "Confirmed ✓" : "Confirm"}
          </Button>
        </div>
      </div>
    </div>
  );
}

export function OgReviewClient({ groups }: { groups: ReviewGroup[] }) {
  const [confirmed, setConfirmed] = useState<Confirmed>({});
  const [images, setImages] = useState<Record<string, string | null>>({});
  const [filter, setFilter] = useState<Filter>("all");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    try {
      setConfirmed(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "{}"));
    } catch {
      // Corrupt storage: start fresh.
    }
  }, []);

  const onConfirm = useCallback((path: string, image: string | null) => {
    setConfirmed((prev) => {
      const next = { ...prev };
      if (image === null) {
        delete next[path];
      } else {
        next[path] = image;
      }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const onImage = useCallback((path: string, image: string | null) => {
    setImages((prev) =>
      prev[path] === image ? prev : { ...prev, [path]: image }
    );
  }, []);

  const all = groups.flatMap((g) => g.routes);
  const isConfirmed = (path: string) =>
    path in confirmed &&
    path in images &&
    confirmed[path] === (images[path] ?? "");
  const done = all.filter((r) => isConfirmed(r.path)).length;
  const defaults = all.filter((r) => images[r.path] === DEFAULT_IMAGE).length;

  const show = (route: ReviewRoute) => {
    if (filter === "todo") {
      return !isConfirmed(route.path);
    }
    if (filter === "default") {
      return images[route.path] === DEFAULT_IMAGE;
    }
    return true;
  };

  const copyTodo = async () => {
    const todo = all.filter((r) => !isConfirmed(r.path)).map((r) => r.path);
    await navigator.clipboard.writeText(todo.join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <>
      <header className="sticky top-0 z-10 -mx-6 flex flex-wrap items-center gap-4 border-b bg-background/90 px-6 py-3 backdrop-blur">
        <h1 className="font-medium text-lg">OG review</h1>
        <span className="font-mono text-muted-foreground text-xs tabular-nums">
          {done} / {all.length} confirmed · {defaults} on default image (of
          those loaded)
        </span>
        <div className="ms-auto flex items-center gap-3">
          <ChoiceControl
            label="Show"
            onChange={setFilter}
            options={FILTERS}
            value={filter}
          />
          <Button onClick={copyTodo} size="sm" variant="outline">
            {copied ? "Copied" : "Copy unconfirmed"}
          </Button>
          <Button
            onClick={() => {
              localStorage.removeItem(STORAGE_KEY);
              setConfirmed({});
            }}
            size="sm"
            variant="ghost"
          >
            Clear
          </Button>
        </div>
      </header>

      {groups.map((group) => {
        const routes = group.routes.filter(show);
        return (
          <section className="flex flex-col gap-3" key={group.title}>
            <h2 className="font-medium text-base">
              {group.title}{" "}
              <span className="font-mono text-muted-foreground text-xs">
                {group.routes.filter((r) => isConfirmed(r.path)).length}/
                {group.routes.length}
              </span>
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
              {group.routes.map((route) => (
                <div
                  className={routes.includes(route) ? undefined : "hidden"}
                  key={route.path}
                >
                  <ReviewCard
                    confirmedImage={confirmed[route.path]}
                    onConfirm={onConfirm}
                    onImage={onImage}
                    route={route}
                  />
                </div>
              ))}
            </div>
          </section>
        );
      })}
    </>
  );
}

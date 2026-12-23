"use client";

import { useEffect, useRef, useState } from "react";
import "@/components/docs/component-gallery/ink.css";
import { cn } from "@/lib/utils";
import "./changelog.css";
import {
  ChangelogDrawing,
  changelogDrawings,
  turningDrawings,
} from "./changelog-drawings";
import { ChangelogImage } from "./changelog-image";
import { approach, type ChangelogPost, clamp } from "./changelog-scene";

/** Degrees the drawing leans towards the pointer. */
const HOVER_TILT = 14;
/** Degrees it leans over a whole scroll. */
const SCROLL_TILT = 26;
/** Pixels between two layers. */
const LAYER_DEPTH = 26;
/** Degrees a globe turns under the pointer; four times that over a scroll. */
const GLOBE_SPIN = 32;

const LAYERS = [
  ["guide", -1],
  ["secondary", 0],
  ["primary", 1],
] as const;
const AXES = ["x", "y", "hover", "scroll"] as const;

/** Turn with the page: over the whole article, or while passing one screen. */
type ScrollRange = "article" | "screen";

interface CoverProps {
  post: ChangelogPost;
  /** 16:9 canvas instead of the drawing's own. */
  wide?: boolean;
  className?: string;
  scroll?: ScrollRange;
  /** Describe the art to screen readers; it is decorative next to a title. */
  labelled?: boolean;
}

/** An entry's cover: its Plotter drawing, or its `image` file without one. */
export function ChangelogCover({
  post,
  wide,
  className,
  scroll,
  labelled,
}: CoverProps) {
  const alt = labelled ? post.imageAlt : undefined;
  if (changelogDrawings[post.slug]) {
    return (
      <DepthCover
        alt={alt}
        className={className}
        scroll={scroll}
        slug={post.slug}
        wide={wide}
      />
    );
  }
  return post.image ? (
    <ChangelogImage
      alt={alt}
      className={cn(
        "rounded-none border-0 bg-transparent dark:bg-transparent",
        !wide && "my-[11%]",
        className
      )}
      src={post.image}
    />
  ) : null;
}

/**
 * At rest: the flat drawing, identical to the Open Graph card. Under a mouse,
 * or as the page scrolls, its three line weights lift onto separate planes and
 * a globe turns about its own axis.
 */
function DepthCover({
  slug,
  wide,
  className,
  scroll,
  alt,
}: Omit<CoverProps, "post" | "labelled"> & { slug: string; alt?: string }) {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [apart, setApart] = useState(false);
  const [turn, setTurn] = useState(0);
  const turns = turningDrawings.has(slug);

  useEffect(() => {
    const element = root.current;
    if (!element) {
      return;
    }
    const surface = element.closest<HTMLElement>(".group") ?? element;
    const still = matchMedia("(prefers-reduced-motion: reduce)");
    const target = { x: 0, y: 0, hover: 0, scroll: 0 };
    const now = { x: 0, y: 0, hover: 0, scroll: 0 };
    let frame = 0;
    let last = 0;

    const render = () => {
      const lift = Math.max(now.hover, now.scroll);
      const ease = turns ? 0.45 : 1;
      const rotateX =
        (now.scroll * SCROLL_TILT * 0.62 - now.y * HOVER_TILT * 0.8) * ease;
      const rotateY = (now.x * HOVER_TILT - now.scroll * SCROLL_TILT) * ease;
      setApart(lift > 0);
      if (turns) {
        setTurn((now.x + now.scroll * 4) * GLOBE_SPIN);
      }
      if (stage.current) {
        const { style } = stage.current;
        const depth = lift * LAYER_DEPTH * (turns ? 0.25 : 1);
        style.transform = lift
          ? `rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`
          : "";
        style.setProperty("--z", `${depth.toFixed(1)}px`);
      }
    };
    const tick = (time: number) => {
      const dt = last ? Math.min(0.05, (time - last) / 1000) : 0.016;
      let moving = false;
      for (const axis of AXES) {
        now[axis] = approach(
          now[axis],
          target[axis],
          axis === "scroll" ? 14 : 8,
          dt
        );
        moving ||= now[axis] !== target[axis];
      }
      render();
      last = moving ? time : 0;
      frame = moving ? requestAnimationFrame(tick) : 0;
    };
    const aim = (next: Partial<typeof target>) => {
      Object.assign(target, next);
      if (AXES.some((axis) => now[axis] !== target[axis])) {
        frame ||= requestAnimationFrame(tick);
      }
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || still.matches) {
        return;
      }
      const box = surface.getBoundingClientRect();
      aim({
        x: clamp(((event.clientX - box.left) / box.width) * 2 - 1, -1, 1),
        y: clamp(((event.clientY - box.top) / box.height) * 2 - 1, -1, 1),
        hover: 1,
      });
    };
    const onLeave = () => aim({ x: 0, y: 0, hover: 0 });
    const onScroll = () => {
      // Two sizes of the cover exist; only the one on screen follows along.
      if (still.matches || !element.clientWidth) {
        aim({ scroll: 0 });
        return;
      }
      const article = element.closest("article");
      const range =
        scroll === "article" && article
          ? Math.max(200, article.offsetHeight - innerHeight * 0.36)
          : innerHeight * 0.8;
      aim({ scroll: clamp(scrollY / range) });
    };

    surface.addEventListener("pointermove", onMove);
    surface.addEventListener("pointerleave", onLeave);
    if (scroll) {
      onScroll();
      addEventListener("scroll", onScroll, { passive: true });
      addEventListener("resize", onScroll);
    }
    return () => {
      cancelAnimationFrame(frame);
      surface.removeEventListener("pointermove", onMove);
      surface.removeEventListener("pointerleave", onLeave);
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onScroll);
    };
  }, [scroll, turns]);

  return (
    <div
      className={cn(
        "text-foreground/90 transition-colors duration-200 group-focus-within:text-chart-1 group-hover:text-chart-1",
        className
      )}
      ref={root}
      style={{ perspective: 900 }}
      {...(alt ? { role: "img", "aria-label": alt } : { "aria-hidden": true })}
    >
      <div className="transform-3d relative" ref={stage}>
        {apart ? (
          LAYERS.map(([layer, plane]) => (
            <div
              className={cn(
                "pointer-events-none",
                layer !== "secondary" && "absolute inset-0"
              )}
              data-layer={layer}
              key={layer}
              style={{
                transform: `translateZ(calc(var(--z, 0px) * ${plane}))`,
              }}
            >
              <ChangelogDrawing slug={slug} turn={turn} wide={wide} />
            </div>
          ))
        ) : (
          <ChangelogDrawing slug={slug} wide={wide} />
        )}
      </div>
    </div>
  );
}

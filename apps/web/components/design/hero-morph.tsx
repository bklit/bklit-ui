"use client";

import { Icon } from "@bklitui/icons";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useHeroMotionPaused } from "./home-hero-section";
import { bindPrecisionCanvas, morphDuration } from "./precision-geometry";
import { drawMorph } from "./precision-surface";

export function HeroMorph() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const elapsed = useRef(0);
  const offscreen = useHeroMotionPaused();
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const element = canvas.current;
    if (!element || offscreen) {
      return;
    }
    const render = bindPrecisionCanvas(element, drawMorph);
    if (!render) {
      return;
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let previous = 0;

    const paint = () => render(reduced.matches ? 0 : elapsed.current);
    const tick = (now: number) => {
      if (previous) {
        elapsed.current =
          (elapsed.current + (now - previous) / 1000) % morphDuration;
      }
      previous = now;
      paint();
      frame = requestAnimationFrame(tick);
    };

    const sync = () => {
      cancelAnimationFrame(frame);
      previous = 0;
      if (document.hidden) {
        return;
      }
      if (paused || reduced.matches) {
        paint();
      } else {
        frame = requestAnimationFrame(tick);
      }
    };
    // Keep the frozen drawing sharp and in sync with the palette, too.
    const resize = new ResizeObserver(paint);
    const theme = new MutationObserver(paint);
    resize.observe(element);
    theme.observe(document.documentElement, {
      attributeFilter: ["class", "style"],
    });
    reduced.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      theme.disconnect();
      reduced.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [offscreen, paused]);

  return (
    <div className="relative mx-auto w-full min-w-0 max-w-2xl">
      <canvas
        aria-hidden
        className="block aspect-[600/440] w-full bg-sidebar"
        height={440}
        ref={canvas}
        width={600}
      />
      <Button
        aria-label={paused ? "Play chart animation" : "Pause chart animation"}
        className="absolute right-0 bottom-0 text-muted-foreground motion-reduce:hidden"
        onClick={() => setPaused((value) => !value)}
        size="icon"
        variant="ghost"
      >
        {paused ? (
          <Icon name="IconPlay" />
        ) : (
          <svg aria-hidden fill="currentColor" viewBox="0 0 24 24">
            <title>Pause</title>
            <path d="M5 4h4v16H5zm10 0h4v16h-4z" />
          </svg>
        )}
      </Button>
    </div>
  );
}

import { Icon } from "@bklitui/icons";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { usePauseWhenOffscreen } from "@/lib/use-pause-when-offscreen";
import { cn } from "@/lib/utils";
import { bindPrecisionCanvas, cycle, type Frame } from "../precision-geometry";

export const plotterWidths = {
  compact: "max-w-md",
  wide: "max-w-lg",
  feature: "max-w-[35rem]",
  home: "max-w-[35rem]",
};

/** Client-side player shared by the homepage morph and the page illustrations. */
export function Plotter({
  draw,
  duration = cycle,
  speed = 1,
  suspended = false,
  size = "compact",
}: {
  draw: (frame: Frame) => void;
  duration?: number;
  speed?: number;
  suspended?: boolean;
  size?: keyof typeof plotterWidths;
}) {
  const { ref, paused: offscreen } = usePauseWhenOffscreen<HTMLCanvasElement>();
  const elapsed = useRef(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element || offscreen || suspended) {
      return;
    }
    const render = bindPrecisionCanvas(element, draw);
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
          (elapsed.current + ((now - previous) * speed) / 1000) % duration;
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
    // Frozen artwork still needs to follow layout and palette changes.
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
  }, [draw, duration, offscreen, paused, ref, speed, suspended]);

  return (
    <div
      className={cn(
        "relative mx-auto w-full min-w-0",
        plotterWidths[size],
        size !== "home" && "hidden lg:block"
      )}
    >
      <canvas
        aria-hidden
        className="block aspect-[600/440] w-full bg-sidebar"
        height={440}
        ref={ref}
        width={600}
      />
      <Button
        aria-label={
          paused || suspended ? "Play chart animation" : "Pause chart animation"
        }
        className={cn(
          "absolute right-0 text-muted-foreground motion-reduce:hidden",
          size === "home" ? "bottom-0" : "bottom-3"
        )}
        disabled={suspended}
        onClick={() => setPaused((value) => !value)}
        size="icon"
        variant="ghost"
      >
        {paused || suspended ? (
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

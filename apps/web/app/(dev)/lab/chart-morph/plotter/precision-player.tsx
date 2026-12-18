"use client";

import { Icon } from "@bklitui/icons";
import { useInView } from "motion/react";
import { useSearchParams } from "next/navigation";
import { type ReactNode, useEffect, useRef, useState } from "react";
import {
  bindPrecisionCanvas,
  cycle,
  morphDuration,
} from "@/components/design/precision-geometry";
import { Button } from "@/components/ui/button";
import {
  RadioGroupPrimitive,
  RadioPrimitive,
} from "@/components/ui/radio-group";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/ui/segmented-control";
import { bindDrawing, still } from "./precision-motion";
import { type Scene, scenes } from "./precision-scenes";

function asScene(value: unknown): Scene {
  return typeof value === "string" && Object.hasOwn(scenes, value)
    ? (value as Scene)
    : "surface";
}

export function PrecisionPlayer({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const surface = useRef<HTMLCanvasElement>(null);
  const blueprint = useRef<HTMLDivElement>(null);
  const scrubber = useRef<HTMLInputElement>(null);
  const time = useRef(0);
  const draw = useRef<(seconds: number) => void>(null);
  const [playing, setPlaying] = useState(true);
  const [depth, setDepth] = useState(true);
  const scene = asScene(useSearchParams().get("view"));
  const duration = depth && scene === "morph" ? morphDuration : cycle;
  const inView = useInView(root);

  function selectScene(value: unknown) {
    const url = new URL(window.location.href);
    const next = asScene(value);
    if (next === "morph" && playing) {
      time.current = 0;
    }
    if (next === "surface") {
      url.searchParams.delete("view");
    } else {
      url.searchParams.set("view", next);
    }
    window.history.replaceState(null, "", url);
  }

  useEffect(() => {
    const container = root.current;
    const slider = scrubber.current;
    const canvas = surface.current;
    const flat = blueprint.current;
    if (!(container && slider && canvas && flat)) {
      return;
    }
    const surfaceFrame = depth
      ? bindPrecisionCanvas(canvas, scenes[scene].draw)
      : null;
    if (time.current > duration) {
      time.current %= duration;
    }
    canvas.hidden = !surfaceFrame;
    flat.hidden = Boolean(surfaceFrame);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const wide = window.matchMedia("(min-width: 448px)");
    const drawings = container.querySelectorAll("svg[data-plotter]");
    let frame = 0;
    let previous = 0;

    function tick(now: number) {
      if (previous) {
        time.current = (time.current + (now - previous) / 1000) % duration;
      }
      previous = now;
      draw.current?.(time.current);
      frame = requestAnimationFrame(tick);
    }

    const sync = () => {
      cancelAnimationFrame(frame);
      previous = 0;
      const svg = drawings[wide.matches ? 0 : 1];
      if (!(svg instanceof SVGSVGElement)) {
        return;
      }
      const render = surfaceFrame ?? bindDrawing(svg);
      draw.current = (seconds) => {
        render(seconds);
        slider.valueAsNumber = seconds;
      };
      draw.current(reduced.matches ? still : time.current);
      if (playing && inView && !(reduced.matches || document.hidden)) {
        frame = requestAnimationFrame(tick);
      }
    };
    sync();
    const redraw = () => surfaceFrame?.(slider.valueAsNumber);
    const resize = new ResizeObserver(redraw);
    const theme = new MutationObserver(redraw);
    if (surfaceFrame) {
      resize.observe(canvas);
      theme.observe(document.documentElement, {
        attributeFilter: ["class", "style", "data-chart-theme"],
      });
    }
    wide.addEventListener("change", sync);
    reduced.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      theme.disconnect();
      wide.removeEventListener("change", sync);
      reduced.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [depth, duration, inView, playing, scene]);

  function seek(seconds: number, resume = false) {
    time.current = seconds;
    draw.current?.(seconds);
    setPlaying(resume);
  }

  return (
    <div className="mx-auto w-full min-w-0 max-w-[560px]" ref={root}>
      <div ref={blueprint}>{children}</div>
      <canvas
        aria-label={scenes[scene].description}
        className="aspect-[600/440] w-full bg-background"
        hidden
        ref={surface}
        role="img"
      />
      <div className="mt-5 flex flex-col items-center gap-3">
        {depth && (
          <SegmentedControl
            aria-label="3D animation"
            render={
              <RadioGroupPrimitive onValueChange={selectScene} value={scene} />
            }
            size="sm"
          >
            {Object.entries(scenes).map(([key, { label }]) => (
              <SegmentedControlItem
                className="max-[400px]:px-1 max-[360px]:text-sm"
                key={key}
                render={<RadioPrimitive.Root value={key} />}
              >
                {label}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        )}
        <div className="flex w-full flex-wrap items-center justify-between gap-x-1 gap-y-2 motion-reduce:justify-center sm:gap-x-2">
          <SegmentedControl
            aria-label="Projection"
            render={
              <RadioGroupPrimitive
                onValueChange={(value) => setDepth(value === "3D")}
                value={depth ? "3D" : "2D"}
              />
            }
            size="sm"
          >
            {["2D", "3D"].map((mode) => (
              <SegmentedControlItem
                key={mode}
                render={<RadioPrimitive.Root value={mode} />}
              >
                {mode}
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
          <div className="hidden motion-safe:contents sm:min-w-0 sm:flex-1 sm:items-center sm:gap-2 sm:motion-safe:flex">
            <Button
              aria-label="Replay"
              onClick={() => seek(0, true)}
              size="icon"
              title="Replay"
              variant="ghost"
            >
              <Icon name="IconArrowRotateClockwise" />
            </Button>
            <Button
              className="sm:min-w-16"
              onClick={() => setPlaying(!playing)}
              size="sm"
              variant="outline"
            >
              {playing ? "Pause" : "Play"}
            </Button>
            <input
              aria-label="Plotter timeline"
              className="order-last h-9 w-full min-w-0 cursor-pointer accent-foreground sm:order-none sm:w-0 sm:flex-1"
              defaultValue={still}
              max={duration}
              min={0}
              onChange={(event) => seek(event.currentTarget.valueAsNumber)}
              ref={scrubber}
              step={0.01}
              type="range"
            />
            <Button onClick={() => seek(still)} size="sm" variant="ghost">
              Inspect
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

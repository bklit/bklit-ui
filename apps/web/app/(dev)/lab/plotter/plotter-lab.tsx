"use client";

import { Icon } from "@bklitui/icons";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChartThemeSelector } from "@/components/chart-theme/chart-theme-selector";
import { MotionOrbit } from "@/components/compare/motion-orbit";
import { plotterWidths } from "@/components/design/plotter/plotter";
import {
  bindPrecisionCanvas,
  cycle,
  morphDuration,
} from "@/components/design/precision-geometry";
import { RecipesTreatmentsIllustration } from "@/components/recipes/recipes-treatments-illustration";
import { Button } from "@/components/ui/button";
import {
  RadioGroupPrimitive,
  RadioPrimitive,
} from "@/components/ui/radio-group";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/ui/segmented-control";
import { cn } from "@/lib/utils";
import { type Study, studies } from "./studies";

const groups = ["Redesigns", "New placements", "Reference"] as const;
const views = { study: "Study", header: "In header", split: "Side by side" };
type View = keyof typeof views;

function choose(id: string, view: View) {
  const params = new URLSearchParams({ study: id });
  if (view !== "study") {
    params.set("view", view);
  }
  window.history.replaceState(null, "", `?${params}`);
}

function StudyNav({ selected, view }: { selected: Study; view: View }) {
  function select(id: string) {
    const next = studies.find((item) => item.id === id);
    choose(
      id,
      view === "split" && next?.group !== "Redesigns" ? "study" : view
    );
  }
  return (
    <nav aria-label="Page studies" className="min-w-0 md:border-r md:pr-5">
      <select
        aria-label="Page study"
        className="h-10 w-full min-w-0 max-w-full rounded-lg border bg-background px-3 md:hidden"
        onChange={(event) => select(event.target.value)}
        value={selected.id}
      >
        {groups.map((group) => (
          <optgroup key={group} label={group}>
            {studies
              .filter((item) => item.group === group)
              .map((item) => (
                <option key={item.id} value={item.id}>
                  {item.page} · {item.title}
                </option>
              ))}
          </optgroup>
        ))}
      </select>
      <div className="hidden gap-8 md:grid">
        {groups.map((group) => (
          <div className="grid gap-1" key={group}>
            <h2 className="mb-1 px-3 font-mono text-[11px] text-muted-foreground uppercase tracking-wider">
              {group}
            </h2>
            {studies.map(
              (item, i) =>
                item.group === group && (
                  <button
                    aria-current={selected === item ? "true" : undefined}
                    className="flex items-center gap-3 rounded-lg px-3 py-2 text-left text-muted-foreground text-sm hover:bg-muted hover:text-foreground aria-current:bg-muted aria-current:font-medium aria-current:text-foreground"
                    key={item.id}
                    onClick={() => select(item.id)}
                    type="button"
                  >
                    <span aria-hidden className="font-mono text-xs opacity-60">
                      {item.group === "Reference"
                        ? "—"
                        : String(i + 1).padStart(2, "0")}
                    </span>
                    {item.page}
                  </button>
                )
            )}
          </div>
        ))}
      </div>
    </nav>
  );
}

function Original({ study }: { study: Study }) {
  return (
    <div className="flex min-w-0 flex-col items-center justify-center gap-3 border-b p-3 md:p-5 lg:border-r lg:border-b-0">
      <span className="font-mono text-muted-foreground text-xs">Original</span>
      <div
        className={cn(
          "flex aspect-[600/440] w-full items-center justify-center",
          study.id === "recipes" ? "max-w-[22rem]" : "max-w-md"
        )}
      >
        {study.id === "recipes" ? (
          <RecipesTreatmentsIllustration className="w-full" />
        ) : (
          <MotionOrbit className="w-full" />
        )}
      </div>
    </div>
  );
}

function Preview({ study, view }: { study: Study; view: View }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const range = useRef<HTMLInputElement>(null);
  const clock = useRef<HTMLSpanElement>(null);
  const elapsed = useRef(0);
  const seek = useRef<(time: number) => void>(null);
  const [paused, setPaused] = useState(false);
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const element = canvas.current;
    const slider = range.current;
    const time = clock.current;
    if (!(element && slider && time)) {
      return;
    }
    const render = bindPrecisionCanvas(element, study.draw);
    if (!render) {
      return;
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    // The homepage morph spans two turns of the shared animation clock.
    const period = study.id === "home" ? morphDuration : cycle;
    const paint = () => {
      const seconds = elapsed.current;
      render(seconds * (period / study.duration));
      slider.valueAsNumber = seconds;
      const label = `${seconds.toFixed(1)} / ${study.duration.toFixed(1)}s`;
      if (time.textContent !== label) {
        time.textContent = label;
      }
    };
    seek.current = (seconds) => {
      elapsed.current = seconds;
      paint();
    };
    let visible = false;
    let frame = 0;
    let last = 0;
    const tick = (now: number) => {
      if (last) {
        const step = (now - last) / (slow ? 2000 : 1000);
        elapsed.current = (elapsed.current + step) % study.duration;
      }
      last = now;
      paint();
      frame = requestAnimationFrame(tick);
    };
    const sync = () => {
      cancelAnimationFrame(frame);
      last = 0;
      if (visible && !document.hidden && !paused && !reduced.matches) {
        frame = requestAnimationFrame(tick);
      }
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      sync();
    });
    const resize = new ResizeObserver(paint);
    const theme = new MutationObserver(paint);
    observer.observe(element);
    resize.observe(element);
    theme.observe(document.documentElement, {
      attributeFilter: ["class", "style"],
    });
    document.addEventListener("visibilitychange", sync);
    reduced.addEventListener("change", sync);
    paint();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      resize.disconnect();
      theme.disconnect();
      document.removeEventListener("visibilitychange", sync);
      reduced.removeEventListener("change", sync);
    };
  }, [paused, slow, study]);

  return (
    <div className="overflow-hidden rounded-2xl border bg-sidebar">
      <div
        className={cn(
          "grid grid-cols-1 items-stretch",
          view === "split" && "lg:grid-cols-2",
          view === "header" && "lg:grid-cols-[1.12fr_1fr]"
        )}
      >
        {view === "split" && <Original study={study} />}
        {view === "header" && (
          <div className="flex flex-col justify-center gap-3 px-6 pt-8 md:px-10 lg:py-14 lg:pr-0">
            <h2 className="text-balance font-bold font-heading text-3xl leading-[1.06] xl:text-5xl">
              {study.heading}
            </h2>
            <p className="text-pretty text-muted-foreground xl:text-lg">
              {study.lead}
            </p>
          </div>
        )}
        <div className="flex min-w-0 flex-col items-center justify-center gap-3 p-3 md:p-5">
          {view === "split" && (
            <span className="font-mono text-muted-foreground text-xs">
              Current
            </span>
          )}
          <canvas
            aria-label={study.description}
            className={cn(
              "aspect-[600/440] w-full bg-sidebar",
              view === "study"
                ? "max-w-[min(44rem,75vh)]"
                : plotterWidths[study.size ?? "compact"]
            )}
            height={440}
            ref={canvas}
            role="img"
            width={600}
          />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-1 border-t bg-background px-3 py-2 sm:flex-nowrap sm:gap-4 sm:px-5">
        <Button
          className="w-16 motion-reduce:hidden"
          onClick={() => setPaused(!paused)}
          size="sm"
          variant="outline"
        >
          {paused ? "Play" : "Pause"}
        </Button>
        <Button
          aria-label="Restart study"
          onClick={() => {
            seek.current?.(0);
            setPaused(false);
          }}
          size="icon"
          variant="ghost"
        >
          <Icon name="IconArrowRotateClockwise" />
        </Button>
        <input
          aria-label="Study timeline"
          className="order-last h-9 w-full min-w-0 cursor-pointer accent-foreground sm:order-none sm:w-0 sm:flex-1"
          defaultValue={0}
          max={study.duration}
          min={0}
          onChange={(event) => {
            seek.current?.(event.currentTarget.valueAsNumber);
            setPaused(true);
          }}
          ref={range}
          step={0.01}
          type="range"
        />
        <span
          className="min-w-24 text-right font-mono text-muted-foreground text-xs tabular-nums"
          ref={clock}
        />
        <Button
          aria-label="Half speed"
          aria-pressed={slow}
          className="motion-reduce:hidden"
          onClick={() => setSlow(!slow)}
          size="sm"
          variant={slow ? "secondary" : "ghost"}
        >
          ½×
        </Button>
      </div>
    </div>
  );
}

export function PlotterLab() {
  const params = useSearchParams();
  const study =
    studies.find((item) => item.id === params.get("study")) ?? studies[0];
  if (!study) {
    return null;
  }
  const split = study.group === "Redesigns";
  const requested = params.get("view");
  const view =
    requested === "header" || (requested === "split" && split)
      ? requested
      : "study";
  return (
    <main className="mx-auto w-full min-w-0 max-w-[1480px] px-4 pb-12 sm:px-8 lg:px-12">
      <header className="flex items-center justify-between border-b py-5">
        <div className="flex items-center gap-3">
          <Link className="font-heading text-xl" href="/">
            Bklit UI
          </Link>
          <span className="text-muted-foreground">/</span>
          <h1 className="font-medium text-sm">Plotter lab</h1>
        </div>
        <ChartThemeSelector />
      </header>
      <div className="grid grid-cols-1 gap-6 pt-6 md:grid-cols-[12rem_minmax(0,1fr)] md:pt-10 lg:gap-10">
        <StudyNav selected={study} view={view} />
        <section className="flex min-w-0 flex-col gap-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              className="flex items-center gap-1 font-mono text-muted-foreground text-xs hover:text-foreground"
              href={study.href}
              rel="noreferrer"
              target="_blank"
            >
              {study.href} <Icon name="IconArrowUpRight" size={14} />
            </Link>
            <SegmentedControl
              aria-label="Preview layout"
              render={
                <RadioGroupPrimitive
                  onValueChange={(value) => choose(study.id, value as View)}
                  value={view}
                />
              }
              size="sm"
            >
              {Object.entries(views).map(
                ([id, name]) =>
                  (id !== "split" || split) && (
                    <SegmentedControlItem
                      key={id}
                      render={<RadioPrimitive.Root value={id} />}
                    >
                      {name}
                    </SegmentedControlItem>
                  )
              )}
            </SegmentedControl>
          </div>
          <div className="grid gap-2">
            <h2 className="font-heading text-3xl sm:text-4xl">{study.title}</h2>
            <p className="text-pretty text-muted-foreground text-sm">
              {study.description}
            </p>
          </div>
          <Preview key={study.id} study={study} view={view} />
          <p className="text-pretty text-muted-foreground text-sm">
            {study.placement}
          </p>
        </section>
      </div>
    </main>
  );
}

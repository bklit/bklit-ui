"use client";

import { ParticleReveal, type ParticleRevealKind } from "@bklitui/ui/charts";
import { readParticleStats } from "@bklitui/ui/charts/particle-reveal/unstable";
import {
  memo,
  type RefObject,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ChoiceControl } from "../regression/lab-controls";
import { KINDS, type SettingsEdits } from "./controls";
import { PARTICLE_SCENES } from "./scenes";

const COUNTS = ["6", "12", "24", "48"] as const;
type Count = (typeof COUNTS)[number];

type TileSize = "small" | "large";

const SMALL_COLUMNS: Record<Count, string> = {
  "6": "grid-cols-6",
  "12": "grid-cols-6",
  "24": "grid-cols-6",
  "48": "grid-cols-8",
};

/** Same window with particles on and off, so the averages compare. */
const RUN_MS = 3500;
const REST_MS = 600;
const SLOW_FRAME_MS = 25;
const READOUT_MS = 250;

interface RunResult {
  fps: number;
  /** Longest frame, including the ones that mount the charts. */
  worst: number;
  slow: number;
  particles: number;
  contexts: number;
  buildMs: number;
  cpuMs: number;
  quality: number;
}

type Results = Record<string, RunResult>;

const resultKey = (count: Count, particles: boolean) =>
  `${count}-${particles ? "on" : "off"}`;

/** Time every frame from `startedAt` for `RUN_MS`, and the engine's peaks along the way. */
function measureRun(startedAt: number, onDone: (result: RunResult) => void) {
  let last = startedAt;
  let frames = 0;
  const result: RunResult = {
    fps: 0,
    worst: 0,
    slow: 0,
    particles: 0,
    contexts: 0,
    buildMs: 0,
    cpuMs: 0,
    quality: 1,
  };
  const sample = () => {
    const now = performance.now();
    const delta = now - last;
    last = now;
    frames++;
    result.worst = Math.max(result.worst, delta);
    result.slow += delta > SLOW_FRAME_MS ? 1 : 0;
    const stats = readParticleStats();
    if (stats.running) {
      result.particles = Math.max(result.particles, stats.particles);
      result.contexts = Math.max(result.contexts, stats.contexts);
      result.buildMs = Math.max(result.buildMs, stats.buildMs);
      result.cpuMs = Math.max(result.cpuMs, stats.cpuMs);
      result.quality = Math.min(result.quality, stats.quality);
    }
    if (now - startedAt >= RUN_MS) {
      onDone({ ...result, fps: (frames * 1000) / (now - startedAt) });
      return;
    }
    handle = requestAnimationFrame(sample);
  };
  let handle = requestAnimationFrame(sample);
  return () => cancelAnimationFrame(handle);
}

const StressGrid = memo(function StressGrid({
  count,
  tiles,
  edits,
  particles,
  run,
}: {
  count: Count;
  tiles: TileSize;
  edits: Record<ParticleRevealKind, SettingsEdits>;
  particles: boolean;
  run: number;
}) {
  return (
    <div
      className={cn(
        "grid items-center gap-4",
        tiles === "small" ? SMALL_COLUMNS[count] : "grid-cols-3"
      )}
      key={run}
    >
      {Array.from({ length: Number(count) }, (_, index) => {
        const kind = KINDS[index % KINDS.length]?.value ?? "ring";
        const scenes = PARTICLE_SCENES[kind];
        const scene =
          scenes[Math.floor(index / KINDS.length) % scenes.length] ?? scenes[0];
        return (
          <ParticleReveal
            className="mx-auto min-w-0"
            {...edits[kind]}
            disabled={!particles}
            key={`${index}-${scene?.id}`}
          >
            {scene?.render()}
          </ParticleReveal>
        );
      })}
    </div>
  );
});

/** Charts with a particle canvas inside the viewport right now. */
function countDrawing(grid: HTMLElement | null): number {
  const canvases =
    grid?.querySelectorAll("[data-slot=particle-reveal] > canvas") ?? [];
  return Array.from(canvases).filter((canvas) => {
    const { top, bottom } = canvas.getBoundingClientRect();
    return bottom > 0 && top < window.innerHeight;
  }).length;
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col">
      <dt className="text-[11px] text-muted-foreground">{label}</dt>
      <dd className="font-medium text-sm tabular-nums">{value}</dd>
    </div>
  );
}

const ms = (value: number) => `${value.toFixed(1)} ms`;

function LiveReadout({ grid }: { grid: RefObject<HTMLElement | null> }) {
  const [live, setLive] = useState(() => ({
    ...readParticleStats(),
    drawing: 0,
  }));
  useEffect(() => {
    const timer = window.setInterval(
      () =>
        setLive({
          ...readParticleStats(),
          drawing: countDrawing(grid.current),
        }),
      READOUT_MS
    );
    return () => window.clearInterval(timer);
  }, [grid]);
  // The engine keeps its last timings after its loop stops.
  const timing = (value: number) => (live.running ? ms(value) : "–");
  // Offscreen charts keep their batch until they scroll into view.
  const waiting = Math.max(0, live.charts - live.drawing);
  return (
    <dl className="grid grid-cols-4 gap-x-6 gap-y-2 xl:grid-cols-8">
      <Stat
        label="Live particles"
        value={live.particles.toLocaleString("en-US")}
      />
      <Stat label="Charts drawing" value={String(live.drawing)} />
      <Stat label="Waiting or offscreen" value={String(waiting)} />
      <Stat label="WebGL contexts" value={String(live.contexts)} />
      <Stat label="Frame time" value={timing(live.frameMs)} />
      <Stat label="Build" value={timing(live.buildMs)} />
      <Stat label="CPU" value={timing(live.cpuMs)} />
      <Stat label="Quality" value={`${Math.round(live.quality * 100)}%`} />
    </dl>
  );
}

const RESULT_COLUMNS: {
  label: string;
  particles: boolean;
  value: (result: RunResult) => string;
}[] = [
  { label: "Fps on", particles: true, value: (r) => r.fps.toFixed(1) },
  { label: "Fps off", particles: false, value: (r) => r.fps.toFixed(1) },
  { label: "Worst frame on", particles: true, value: (r) => ms(r.worst) },
  { label: "Worst frame off", particles: false, value: (r) => ms(r.worst) },
  {
    label: `Over ${SLOW_FRAME_MS} ms on`,
    particles: true,
    value: (r) => String(r.slow),
  },
  {
    label: `Over ${SLOW_FRAME_MS} ms off`,
    particles: false,
    value: (r) => String(r.slow),
  },
  {
    label: "Peak particles",
    particles: true,
    value: (r) => r.particles.toLocaleString("en-US"),
  },
  { label: "Contexts", particles: true, value: (r) => String(r.contexts) },
  { label: "Peak build", particles: true, value: (r) => ms(r.buildMs) },
  { label: "Peak CPU", particles: true, value: (r) => ms(r.cpuMs) },
  {
    label: "Lowest quality",
    particles: true,
    value: (r) => `${Math.round(r.quality * 100)}%`,
  },
];

/** Last run per count, with particles on and off. Always full height, so results never move the charts mid-run. */
function ResultsTable({
  results,
  current,
}: {
  results: Results;
  current: Count;
}) {
  return (
    <table
      className="w-full text-right text-xs tabular-nums"
      data-stress-results
    >
      <thead className="text-muted-foreground">
        <tr className="border-b align-bottom">
          <th className="py-1 text-left font-normal">Charts</th>
          {RESULT_COLUMNS.map(({ label }) => (
            <th className="py-1 pl-3 font-normal" key={label}>
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {COUNTS.map((count) => (
          <tr
            className={cn(
              "border-b last:border-b-0",
              count === current ? "text-foreground" : "text-muted-foreground"
            )}
            key={count}
          >
            <td className="py-1 text-left">{count}</td>
            {RESULT_COLUMNS.map(({ label, particles, value }) => {
              const result = results[resultKey(count, particles)];
              return (
                <td className="py-1 pl-3" key={label}>
                  {result ? value(result) : "–"}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function StressView({
  edits,
  particles,
  run,
  startedAt,
  onParticlesChange,
  onReplay,
}: {
  edits: Record<ParticleRevealKind, SettingsEdits>;
  particles: boolean;
  run: number;
  /** When the current run was asked for, so frames spent mounting count too. */
  startedAt: RefObject<number>;
  onParticlesChange: (on: boolean) => void;
  onReplay: () => void;
}) {
  const [count, setCount] = useState<Count>("12");
  const [tiles, setTiles] = useState<TileSize>("small");
  const [results, setResults] = useState<Results>({});
  const [comparing, setComparing] = useState(false);
  const grid = useRef<HTMLDivElement>(null);
  const finishRun = useRef<(() => void) | null>(null);
  const cancelled = useRef(false);

  // Remeasure on every replay; count, tiles and particles only change with one.
  useEffect(
    () =>
      measureRun(startedAt.current, (result) => {
        setResults((previous) => ({
          ...previous,
          [resultKey(count, particles)]: result,
        }));
        finishRun.current?.();
        finishRun.current = null;
      }),
    [run, count, particles, startedAt]
  );

  useEffect(() => {
    cancelled.current = false;
    return () => {
      cancelled.current = true;
    };
  }, []);

  const compare = useCallback(
    async (counts: readonly Count[]) => {
      setComparing(true);
      for (const next of counts) {
        for (const on of [false, true]) {
          if (cancelled.current) {
            return;
          }
          await new Promise<void>((resolve) => {
            finishRun.current = resolve;
            setCount(next);
            onParticlesChange(on);
          });
          await new Promise((resolve) => setTimeout(resolve, REST_MS));
        }
      }
      setComparing(false);
    },
    [onParticlesChange]
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <ChoiceControl
          disabled={comparing}
          label="Charts"
          onChange={(next: Count) => {
            setCount(next);
            onReplay();
          }}
          options={COUNTS.map((value) => ({ value, label: value }))}
          value={count}
        />
        <ChoiceControl
          disabled={comparing}
          label="Tiles"
          onChange={(next: TileSize) => {
            setTiles(next);
            onReplay();
          }}
          options={[
            { value: "small", label: "Small" },
            { value: "large", label: "Large, mostly offscreen" },
          ]}
          value={tiles}
        />
        <div className="ml-auto flex items-center gap-2">
          <Button
            disabled={comparing}
            onClick={() => compare([count])}
            size="sm"
            variant="outline"
          >
            Compare on / off
          </Button>
          <Button
            disabled={comparing}
            onClick={() => compare(COUNTS)}
            size="sm"
            variant="outline"
          >
            Compare every count
          </Button>
        </div>
      </div>
      <div className="flex flex-col gap-3 border-y py-3">
        <LiveReadout grid={grid} />
        <ResultsTable current={count} results={results} />
      </div>
      <div className="overflow-x-clip px-6 py-4" ref={grid}>
        <StressGrid
          count={count}
          edits={edits}
          particles={particles}
          run={run}
          tiles={tiles}
        />
      </div>
    </div>
  );
}

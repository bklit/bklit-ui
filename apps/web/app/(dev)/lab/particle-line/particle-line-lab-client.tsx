"use client";

import {
  ChartTooltip,
  Grid,
  LineChart,
  XAxis,
  YAxis,
} from "@bklitui/ui/charts";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { PillPicker } from "../regression/lab-controls";
import type { ParticleLineEffect } from "./effects";
import {
  type DataShape,
  DEFAULT_CONFIG,
  generateData,
  MORPH_PRESETS,
  type MorphConfig,
  PALETTES,
  type PaletteName,
  type ParticleLabConfig,
  type RevealConfig,
  revealPreset,
} from "./lab-config";
import {
  type MorphMode,
  type MorphOrder,
  ParticleLine,
} from "./lab-particle-line";

interface Saved {
  file: string;
  config: ParticleLabConfig;
}

const MARGIN = { top: 28, right: 24, bottom: 36, left: 24 };
const MARGIN_AXES = { top: 28, right: 24, bottom: 36, left: 56 };
const AUTO_REPLAY_MS = 450;

const randomSeed = () => Math.floor(Math.random() * 1_000_000);

function SliderRow({
  label,
  value,
  min,
  max,
  step,
  format = (v) => String(v),
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format?: (v: number) => string;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-mono tabular-nums">{format(value)}</span>
      </div>
      <Slider
        max={max}
        min={min}
        onValueChange={(v) => onChange(Array.isArray(v) ? (v[0] ?? min) : v)}
        step={step}
        value={value}
      />
    </div>
  );
}

function RangeRow({
  label,
  value,
  min,
  max,
  step,
  format = (v) => String(v),
  onChange,
}: {
  label: string;
  value: [number, number];
  min: number;
  max: number;
  step: number;
  format?: (v: number) => string;
  onChange: (v: [number, number]) => void;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-mono tabular-nums">
          {format(value[0])} – {format(value[1])}
        </span>
      </div>
      <Slider
        max={max}
        min={min}
        onValueChange={(v) => {
          if (Array.isArray(v) && v.length === 2) {
            onChange([v[0] ?? min, v[1] ?? max]);
          }
        }}
        step={step}
        value={value}
      />
    </div>
  );
}

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 text-xs">
      <span className="text-muted-foreground">{label}</span>
      <Switch aria-label={label} checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

function Group({
  title,
  actions,
  children,
}: {
  title: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 border-b pb-4 last:border-b-0 last:pb-0">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-mono text-[11px] text-muted-foreground uppercase tracking-widest">
          {title}
        </h3>
        {actions}
      </div>
      {children}
    </div>
  );
}

const ms = (v: number) => `${v}ms`;
const px = (v: number) => `${v}px`;
const pct = (v: number) => `${Math.round(v * 100)}%`;
const fixed = (digits: number) => (v: number) => v.toFixed(digits);

const MORPH_MODES: { value: MorphMode; label: string }[] = [
  { value: "shatter", label: "Shatter" },
  { value: "dissolve", label: "Dissolve" },
  { value: "flow", label: "Flow" },
  { value: "vortex", label: "Vortex" },
];
const MORPH_ORDERS: { value: MorphOrder; label: string }[] = [
  { value: "ltr", label: "Left → right" },
  { value: "rtl", label: "Right → left" },
  { value: "center", label: "Centre out" },
  { value: "edges", label: "Edges in" },
  { value: "random", label: "Random" },
];
const EFFECTS: { value: ParticleLineEffect; label: string }[] = [
  { value: "assemble", label: "Assemble" },
  { value: "comet", label: "Comet" },
  { value: "stardust", label: "Stardust" },
];
const SHAPES: { value: DataShape; label: string }[] = [
  { value: "trend", label: "Trend" },
  { value: "seasonal", label: "Seasonal" },
  { value: "spiky", label: "Spiky" },
  { value: "steps", label: "Steps" },
];
const PALETTE_OPTIONS = (Object.keys(PALETTES) as PaletteName[]).map((p) => ({
  value: p,
  label: p,
}));

export function ParticleLineLabClient() {
  const [config, setConfig] = useState<ParticleLabConfig>(DEFAULT_CONFIG);
  const [prevSeed, setPrevSeed] = useState<number | null>(null);
  const [replayKey, setReplayKey] = useState(0);
  const [autoReplay, setAutoReplay] = useState(true);
  const [stageDark, setStageDark] = useState(true);
  /** Hold the reveal / transition at a point (null = play). */
  const [scrub, setScrub] = useState<number | null>(null);
  const [slowMo, setSlowMo] = useState(1);
  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("scrub");
    if (param !== null && Number.isFinite(Number(param))) {
      setScrub(Number(param));
    }
  }, []);
  const [saved, setSaved] = useState<Saved[]>([]);
  const [status, setStatus] = useState<string | null>(null);

  const data = useMemo(
    () => generateData(config.seed, config.data),
    [config.seed, config.data]
  );

  const seedRef = useRef(config.seed);
  seedRef.current = config.seed;
  /** New seed → new data → the transition plays. */
  const nextSeed = useCallback((seed = randomSeed()) => {
    setPrevSeed(seedRef.current);
    setConfig((c) => ({ ...c, seed }));
  }, []);
  /** Back to the previous dataset — replays the transition in reverse. */
  const swapBack = useCallback(() => {
    nextSeed(prevSeed ?? undefined);
  }, [nextSeed, prevSeed]);
  const replayReveal = useCallback(() => setReplayKey((k) => k + 1), []);

  // Auto-replay: knob changes re-run whatever they tune, once they settle.
  const swapRef = useRef(swapBack);
  swapRef.current = swapBack;
  const morphKey = JSON.stringify(config.morph);
  const revealKey = JSON.stringify([
    config.reveal,
    config.glow,
    config.strokeWidth,
  ]);
  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current || !autoReplay) {
      return;
    }
    const t = window.setTimeout(() => swapRef.current(), AUTO_REPLAY_MS);
    return () => window.clearTimeout(t);
  }, [morphKey]);
  useEffect(() => {
    if (firstRun.current || !autoReplay) {
      return;
    }
    const t = window.setTimeout(replayReveal, AUTO_REPLAY_MS);
    return () => window.clearTimeout(t);
  }, [revealKey]);
  useEffect(() => {
    firstRun.current = false;
  }, []);

  const setMorph = (patch: Partial<MorphConfig>) =>
    setConfig((c) => ({ ...c, morph: { ...c.morph, ...patch } }));
  const setReveal = (patch: Partial<RevealConfig>) =>
    setConfig((c) => ({ ...c, reveal: { ...c.reveal, ...patch } }));

  const refresh = useCallback(async () => {
    const res = await fetch("/lab/particle-line/save");
    if (res.ok) {
      setSaved(((await res.json()) as { saved: Saved[] }).saved);
    }
  }, []);
  useEffect(() => {
    refresh();
  }, [refresh]);

  const save = async () => {
    await navigator.clipboard
      .writeText(JSON.stringify(config, null, 2))
      .catch(() => undefined);
    const res = await fetch("/lab/particle-line/save", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ config }),
    });
    if (res.ok) {
      const { path } = (await res.json()) as { path: string };
      setStatus(`Saved + copied → ${path}`);
      refresh();
    } else {
      setStatus("Copied to clipboard (save endpoint failed)");
    }
  };

  const apply = (next: ParticleLabConfig) => {
    setPrevSeed(config.seed);
    setConfig(next);
  };

  // Keyboard: N = new data, B = back, R = replay reveal.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        event.metaKey ||
        event.ctrlKey ||
        target?.closest("input, textarea, [role='slider']")
      ) {
        return;
      }
      const key = event.key.toLowerCase();
      if (key === "n") {
        nextSeed();
      } else if (key === "b") {
        swapBack();
      } else if (key === "r") {
        replayReveal();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [nextSeed, replayReveal, swapBack]);

  const { reveal, morph } = config;
  const colors = PALETTES[config.palette];
  const {
    effect: revealEffect,
    duration,
    density,
    spread,
    trail,
    ...fx
  } = reveal;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b pb-3">
        <div className="flex flex-col gap-0.5">
          <h1 className="font-medium text-lg">Particle line lab</h1>
          <p className="text-muted-foreground text-sm">
            Click the chart (or press N) for new data — the line breaks up and
            reforms. B goes back, R replays the reveal. Knobs to tweak, save to
            keep.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-muted-foreground text-xs tabular-nums">
            seed {config.seed}
          </span>
          <Button onClick={() => nextSeed()} size="sm" variant="outline">
            New data
          </Button>
          <Button onClick={swapBack} size="sm" variant="outline">
            Back
          </Button>
          <Button onClick={replayReveal} size="sm" variant="outline">
            Replay reveal
          </Button>
          <Button onClick={save} size="sm">
            Save
          </Button>
        </div>
      </div>
      {status ? (
        <p className="font-mono text-muted-foreground text-xs">{status}</p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-4">
          {/* biome-ignore lint/a11y/noNoninteractiveElementInteractions lint/a11y/useKeyWithClickEvents lint/a11y/noStaticElementInteractions: lab stage; the N key does the same */}
          <div
            className={cn(
              "relative cursor-pointer rounded-xl border p-4",
              stageDark ? "dark bg-neutral-950 text-neutral-100" : "bg-card"
            )}
            onClick={() => nextSeed()}
          >
            <div className="h-[520px] w-full">
              <LineChart
                aspectRatio={undefined}
                className="h-full w-full"
                data={data as unknown as Record<string, unknown>[]}
                key={replayKey}
                margin={config.showAxes ? MARGIN_AXES : MARGIN}
                yDomainTweenDuration={config.yTween}
              >
                {config.showAxes ? <Grid horizontal /> : null}
                <ParticleLine
                  colors={colors}
                  dataKey="value"
                  density={density}
                  duration={duration}
                  effect={revealEffect}
                  fx={fx}
                  glow={config.glow}
                  morph={morph.enabled ? morph : false}
                  scrub={scrub}
                  seed={config.seed}
                  slowMo={slowMo}
                  spread={spread}
                  stroke={colors[1]}
                  strokeWidth={config.strokeWidth}
                  trail={trail}
                />
                <XAxis />
                {config.showAxes ? <YAxis /> : null}
                <ChartTooltip />
              </LineChart>
            </div>
          </div>

          {saved.length > 0 ? (
            <div className="flex flex-col gap-2">
              <h3 className="font-mono text-[11px] text-muted-foreground uppercase tracking-widest">
                Saved
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {saved.map((s) => (
                  <Button
                    key={s.file}
                    onClick={() => apply(s.config)}
                    size="xs"
                    title={s.file}
                    variant="outline"
                  >
                    <span
                      className="mr-1 inline-block size-2 rounded-full"
                      style={{ background: PALETTES[s.config.palette][1] }}
                    />
                    {s.config.morph.mode} · {s.config.reveal.effect} ·{" "}
                    {s.file.slice(5, 16).replace("T", " ")}
                  </Button>
                ))}
              </div>
            </div>
          ) : null}
        </div>

        <aside className="flex max-h-[calc(100vh-8rem)] flex-col gap-4 overflow-y-auto rounded-xl border p-4 lg:sticky lg:top-20">
          <Group
            actions={
              <Switch
                aria-label="Transition on"
                checked={morph.enabled}
                onCheckedChange={(enabled) => setMorph({ enabled })}
              />
            }
            title="Data transition"
          >
            <PillPicker
              label="Mode"
              onChange={(mode) =>
                setConfig((c) => ({
                  ...c,
                  morph: { enabled: c.morph.enabled, ...MORPH_PRESETS[mode] },
                }))
              }
              options={MORPH_MODES}
              value={morph.mode}
            />
            <PillPicker
              label="Order"
              onChange={(order) => setMorph({ order })}
              options={MORPH_ORDERS}
              value={morph.order}
            />
            <SliderRow
              format={ms}
              label="Duration"
              max={4000}
              min={400}
              onChange={(duration) => setMorph({ duration })}
              step={50}
              value={morph.duration}
            />
            <SliderRow
              format={pct}
              label="Stagger (0 = all at once)"
              max={1}
              min={0}
              onChange={(stagger) => setMorph({ stagger })}
              step={0.01}
              value={morph.stagger}
            />
            <SliderRow
              format={px}
              label={morph.mode === "vortex" ? "Spin" : "Force"}
              max={300}
              min={0}
              onChange={(force) => setMorph({ force })}
              step={1}
              value={morph.force}
            />
            <SliderRow
              format={pct}
              label="Chaos"
              max={1}
              min={0}
              onChange={(chaos) => setMorph({ chaos })}
              step={0.01}
              value={morph.chaos}
            />
            <SliderRow
              format={px}
              label="Turbulence"
              max={40}
              min={0}
              onChange={(turbulence) => setMorph({ turbulence })}
              step={0.5}
              value={morph.turbulence}
            />
            <SliderRow
              format={px}
              label="Gravity (− lifts)"
              max={120}
              min={-120}
              onChange={(gravity) => setMorph({ gravity })}
              step={1}
              value={morph.gravity}
            />
            <SliderRow
              format={px}
              label="Wind"
              max={160}
              min={-160}
              onChange={(wind) => setMorph({ wind })}
              step={1}
              value={morph.wind}
            />
            <SliderRow
              format={fixed(2)}
              label="Burst (low = explosive)"
              max={3}
              min={0.15}
              onChange={(burst) => setMorph({ burst })}
              step={0.05}
              value={morph.burst}
            />
            <SliderRow
              format={fixed(2)}
              label="Landing (high = soft)"
              max={4}
              min={0.3}
              onChange={(landing) => setMorph({ landing })}
              step={0.05}
              value={morph.landing}
            />
            <SliderRow
              format={pct}
              label="Line hand-off"
              max={0.6}
              min={0.02}
              onChange={(lineFade) => setMorph({ lineFade })}
              step={0.01}
              value={morph.lineFade}
            />
            <SliderRow
              format={fixed(1)}
              label="Density (per px)"
              max={14}
              min={0.5}
              onChange={(d) => setMorph({ density: d })}
              step={0.5}
              value={morph.density}
            />
            <RangeRow
              format={fixed(1)}
              label="Size"
              max={8}
              min={0.5}
              onChange={(size) => setMorph({ size })}
              step={0.1}
              value={morph.size}
            />
            <SliderRow
              format={pct}
              label="Heat"
              max={1.5}
              min={0}
              onChange={(heat) => setMorph({ heat })}
              step={0.01}
              value={morph.heat}
            />
            <SliderRow
              format={pct}
              label="Twinkle"
              max={1}
              min={0}
              onChange={(twinkle) => setMorph({ twinkle })}
              step={0.01}
              value={morph.twinkle}
            />
            <SliderRow
              format={ms}
              label="Y-axis tween"
              max={2500}
              min={0}
              onChange={(yTween) => setConfig((c) => ({ ...c, yTween }))}
              step={50}
              value={config.yTween}
            />
          </Group>

          <Group title="Reveal">
            <PillPicker
              label="Effect"
              onChange={(effect) =>
                setConfig((c) => ({ ...c, reveal: revealPreset(effect) }))
              }
              options={EFFECTS}
              value={revealEffect}
            />
            <SliderRow
              format={ms}
              label="Duration"
              max={4000}
              min={300}
              onChange={(v) => setReveal({ duration: v })}
              step={50}
              value={duration}
            />
            <SliderRow
              format={fixed(1)}
              label="Density (per px)"
              max={14}
              min={0.5}
              onChange={(v) => setReveal({ density: v })}
              step={0.5}
              value={density}
            />
            <SliderRow
              format={px}
              label={
                revealEffect === "assemble" ? "Spread" : "Spread (speed ×)"
              }
              max={400}
              min={0}
              onChange={(v) => setReveal({ spread: v })}
              step={1}
              value={spread}
            />
            <SliderRow
              format={px}
              label="Hot trail"
              max={300}
              min={5}
              onChange={(v) => setReveal({ trail: v })}
              step={1}
              value={trail}
            />
            <RangeRow
              format={(v) => `${v.toFixed(2)}s`}
              label="Particle life"
              max={4}
              min={0.05}
              onChange={(life) => setReveal({ life })}
              step={0.05}
              value={reveal.life}
            />
            <RangeRow
              format={fixed(0)}
              label="Speed (emit effects)"
              max={400}
              min={0}
              onChange={(speed) => setReveal({ speed })}
              step={1}
              value={reveal.speed}
            />
            <RangeRow
              format={fixed(1)}
              label="Size"
              max={8}
              min={0.5}
              onChange={(size) => setReveal({ size })}
              step={0.1}
              value={reveal.size}
            />
            <SliderRow
              format={pct}
              label="Backward (emit)"
              max={1}
              min={0}
              onChange={(backward) => setReveal({ backward })}
              step={0.01}
              value={reveal.backward}
            />
            <SliderRow
              format={fixed(0)}
              label="Gravity (emit)"
              max={150}
              min={-150}
              onChange={(gravity) => setReveal({ gravity })}
              step={1}
              value={reveal.gravity}
            />
            <SliderRow
              format={fixed(2)}
              label="Drag (emit)"
              max={4}
              min={0}
              onChange={(drag) => setReveal({ drag })}
              step={0.05}
              value={reveal.drag}
            />
            <SliderRow
              format={pct}
              label="Twinkle"
              max={1}
              min={0}
              onChange={(twinkle) => setReveal({ twinkle })}
              step={0.01}
              value={reveal.twinkle}
            />
            <SliderRow
              format={fixed(1)}
              label="Cooling (emit)"
              max={8}
              min={0}
              onChange={(cooling) => setReveal({ cooling })}
              step={0.1}
              value={reveal.cooling}
            />
            <SliderRow
              format={px}
              label="Head flare (emit)"
              max={90}
              min={0}
              onChange={(flare) => setReveal({ flare })}
              step={1}
              value={reveal.flare}
            />
            <SliderRow
              format={fixed(2)}
              label="Trail heat"
              max={4}
              min={0}
              onChange={(heatGain) => setReveal({ heatGain })}
              step={0.05}
              value={reveal.heatGain}
            />
          </Group>

          <Group title="Line">
            <PillPicker
              label="Palette"
              onChange={(palette) => setConfig((c) => ({ ...c, palette }))}
              options={PALETTE_OPTIONS}
              value={config.palette}
            />
            <SliderRow
              format={px}
              label="Stroke width"
              max={6}
              min={0.75}
              onChange={(strokeWidth) =>
                setConfig((c) => ({ ...c, strokeWidth }))
              }
              step={0.25}
              value={config.strokeWidth}
            />
            <SliderRow
              format={pct}
              label="Glow opacity"
              max={1}
              min={0}
              onChange={(opacity) =>
                setConfig((c) => ({ ...c, glow: { ...c.glow, opacity } }))
              }
              step={0.01}
              value={config.glow.opacity}
            />
            <SliderRow
              format={px}
              label="Glow blur"
              max={5}
              min={0}
              onChange={(blur) =>
                setConfig((c) => ({ ...c, glow: { ...c.glow, blur } }))
              }
              step={0.1}
              value={config.glow.blur}
            />
            <SliderRow
              format={(v) => `${v.toFixed(2)}×`}
              label="Glow width"
              max={4}
              min={1}
              onChange={(width) =>
                setConfig((c) => ({ ...c, glow: { ...c.glow, width } }))
              }
              step={0.05}
              value={config.glow.width}
            />
          </Group>

          <Group title="Data">
            <PillPicker
              label="Shape"
              onChange={(shape) =>
                setConfig((c) => ({ ...c, data: { ...c.data, shape } }))
              }
              options={SHAPES}
              value={config.data.shape}
            />
            <SliderRow
              label="Points"
              max={180}
              min={6}
              onChange={(points) =>
                setConfig((c) => ({ ...c, data: { ...c.data, points } }))
              }
              step={1}
              value={config.data.points}
            />
            <SliderRow
              format={pct}
              label="Volatility"
              max={1}
              min={0}
              onChange={(volatility) =>
                setConfig((c) => ({ ...c, data: { ...c.data, volatility } }))
              }
              step={0.01}
              value={config.data.volatility}
            />
            <ToggleRow
              checked={config.data.jumpRange}
              label="Jump order of magnitude"
              onChange={(jumpRange) =>
                setConfig((c) => ({ ...c, data: { ...c.data, jumpRange } }))
              }
            />
          </Group>

          <Group
            actions={
              <Switch
                aria-label="Hold frame"
                checked={scrub !== null}
                onCheckedChange={(on) => setScrub(on ? 0.4 : null)}
              />
            }
            title="Scrub"
          >
            <SliderRow
              format={pct}
              label={
                scrub === null
                  ? "Hold frame (off — playing)"
                  : "Hold frame (last change)"
              }
              max={1}
              min={0}
              onChange={setScrub}
              step={0.005}
              value={scrub ?? 0}
            />
            <SliderRow
              format={(v) => `${v.toFixed(1)}×`}
              label="Slow-mo"
              max={10}
              min={1}
              onChange={setSlowMo}
              step={0.5}
              value={slowMo}
            />
          </Group>

          <Group title="Lab">
            <ToggleRow
              checked={autoReplay}
              label="Replay on knob change"
              onChange={setAutoReplay}
            />
            <ToggleRow
              checked={config.showAxes}
              label="Grid + y-axis"
              onChange={(showAxes) => setConfig((c) => ({ ...c, showAxes }))}
            />
            <ToggleRow
              checked={stageDark}
              label="Dark stage"
              onChange={setStageDark}
            />
            <Button
              onClick={() => {
                setPrevSeed(config.seed);
                setConfig(DEFAULT_CONFIG);
              }}
              size="sm"
              variant="outline"
            >
              Reset all
            </Button>
          </Group>
        </aside>
      </div>
    </div>
  );
}

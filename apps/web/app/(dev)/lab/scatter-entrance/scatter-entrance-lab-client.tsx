"use client";

import {
  ChartTooltip,
  Grid,
  Scatter,
  ScatterChart,
  XAxis,
  YAxis,
} from "@bklitui/ui/charts";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { PillPicker } from "../regression/lab-controls";
import {
  clonePresets,
  DATASETS,
  type Dataset,
  type DatasetId,
  DEFAULT_CONFIG,
  EASING_LABELS,
  type EasingId,
  type EntranceOrder,
  type EntranceSettings,
  type EntranceType,
  entranceTotal,
  generateDataset,
  type RadialOrigin,
  type ScatterEntranceConfig,
  type StaggerShape,
  type TunableType,
  TYPE_LABELS,
  TYPE_NOTES,
  TYPE_PRESETS,
} from "./lab-config";
import { type DotTiming, LabScatter } from "./lab-scatter";

interface Saved {
  file: string;
  config: ScatterEntranceConfig;
}

const MARGIN = { top: 24, right: 24, bottom: 36, left: 48 };
const PROD_DURATION_MS = 1100;
const AUTO_REPLAY_MS = 350;
const ENDPOINT = "/lab/scatter-entrance/save";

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

const ms = (v: number) => `${Math.round(v)}ms`;
const px = (v: number) => `${v}px`;
const pct = (v: number) => `${Math.round(v * 100)}%`;
const fixed = (digits: number) => (v: number) => v.toFixed(digits);

const TYPES = (Object.keys(TYPE_LABELS) as EntranceType[]).map((t) => ({
  value: t,
  label: TYPE_LABELS[t],
}));
const ORDERS: { value: EntranceOrder; label: string }[] = [
  { value: "x", label: "Left → right" },
  { value: "radial", label: "Radial" },
  { value: "y", label: "Bottom → top" },
  { value: "random", label: "Random" },
  { value: "together", label: "Together" },
];
const ORIGINS: { value: RadialOrigin; label: string }[] = [
  { value: "center", label: "Centre" },
  { value: "left", label: "Left" },
  { value: "bottom-left", label: "Bottom-left" },
];
const SHAPES: { value: StaggerShape; label: string }[] = [
  { value: "even", label: "Even" },
  { value: "burst", label: "Burst first" },
  { value: "build", label: "Build up" },
  { value: "both", label: "Both ends" },
];
const EASINGS = (Object.keys(EASING_LABELS) as EasingId[]).map((e) => ({
  value: e,
  label: EASING_LABELS[e],
}));
const DATASET_OPTIONS = DATASETS.map((d) => ({ value: d.id, label: d.label }));

/* -------------------------------------------------------------------------- */
/* Timeline — when dots land, and when the chart hands off                    */
/* -------------------------------------------------------------------------- */

const BINS = 64;

function Timeline({
  timings,
  handoff,
  hold,
}: {
  timings: DotTiming[];
  handoff: number;
  hold: number | null;
}) {
  const span = Math.max(handoff, ...timings.map((t) => t.end), 1);
  const starts = new Array<number>(BINS).fill(0);
  const ends = new Array<number>(BINS).fill(0);
  const bin = (v: number) => Math.min(BINS - 1, Math.floor((v / span) * BINS));
  for (const t of timings) {
    starts[bin(t.start)] = (starts[bin(t.start)] ?? 0) + 1;
    ends[bin(t.end)] = (ends[bin(t.end)] ?? 0) + 1;
  }
  const peak = Math.max(1, ...starts, ...ends);
  const lateDots = timings.filter((t) => t.end > handoff + 1).length;
  const W = 1000;
  const H = 64;
  const bw = W / BINS;
  return (
    <div className="flex flex-col gap-1.5">
      <svg
        aria-label="Entrance timeline"
        className="h-16 w-full"
        preserveAspectRatio="none"
        role="img"
        viewBox={`0 0 ${W} ${H}`}
      >
        {starts.map((n, i) => (
          <rect
            className="fill-muted-foreground/25"
            height={(n / peak) * (H - 4)}
            key={`s${i}`}
            width={bw - 1}
            x={i * bw}
            y={H - (n / peak) * (H - 4)}
          />
        ))}
        {ends.map((n, i) => (
          <rect
            className="fill-primary/70"
            height={(n / peak) * (H - 4)}
            key={`e${i}`}
            width={(bw - 1) / 2}
            x={i * bw + bw / 4}
            y={H - (n / peak) * (H - 4)}
          />
        ))}
        <line
          className="stroke-destructive"
          strokeDasharray="4 3"
          strokeWidth={2}
          x1={(handoff / span) * W}
          x2={(handoff / span) * W}
          y1={0}
          y2={H}
        />
        {hold === null ? null : (
          <line
            className="stroke-foreground"
            strokeWidth={2}
            x1={(hold / span) * W}
            x2={(hold / span) * W}
            y1={0}
            y2={H}
          />
        )}
      </svg>
      <div className="flex flex-wrap justify-between gap-2 font-mono text-[11px] text-muted-foreground">
        <span>
          grey = dot starts · colour = dot lands · red dash = chart hand-off (
          {ms(handoff)})
        </span>
        <span className={lateDots > 0 ? "text-destructive" : undefined}>
          {lateDots > 0
            ? `${lateDots} dots still animating at hand-off → they pop`
            : `all ${timings.length} dots land before hand-off`}
        </span>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* One chart                                                                  */
/* -------------------------------------------------------------------------- */

function EntranceChart({
  dataset,
  config,
  speed,
  hold,
  onTimeline,
}: {
  dataset: Dataset;
  config: ScatterEntranceConfig;
  speed: number;
  hold: number | null;
  onTimeline?: (dataKey: string, timings: DotTiming[]) => void;
}) {
  const isCurrent = config.type === "current";
  const settings = isCurrent ? null : config.types[config.type as TunableType];
  const handoff = settings ? entranceTotal(settings) : PROD_DURATION_MS;
  return (
    <ScatterChart
      animationDuration={isCurrent ? PROD_DURATION_MS : handoff / speed}
      aspectRatio={undefined}
      className="h-full w-full"
      data={dataset.data}
      jitter={dataset.jitter}
      margin={MARGIN}
    >
      <Grid horizontal />
      {dataset.series.map((s) =>
        settings ? (
          <LabScatter
            dataKey={s.key}
            hold={hold}
            key={s.key}
            onTimeline={onTimeline}
            radius={s.radius}
            seed={config.seed}
            settings={settings}
            speed={speed}
            strokeWidth={s.strokeWidth ?? 0}
          />
        ) : (
          <Scatter
            dataKey={s.key}
            key={s.key}
            radius={s.radius}
            strokeWidth={s.strokeWidth ?? 0}
          />
        )
      )}
      <YAxis />
      <XAxis />
      <ChartTooltip />
    </ScatterChart>
  );
}

/* -------------------------------------------------------------------------- */
/* Lab                                                                        */
/* -------------------------------------------------------------------------- */

export function ScatterEntranceLabClient() {
  const [config, setConfig] = useState<ScatterEntranceConfig>(DEFAULT_CONFIG);
  const [defaults, setDefaults] = useState(TYPE_PRESETS);
  const [replayKey, setReplayKey] = useState(0);
  const [autoReplay, setAutoReplay] = useState(true);
  const [stageDark, setStageDark] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [hold, setHold] = useState<number | null>(null);
  const [saved, setSaved] = useState<Saved[]>([]);
  const [status, setStatus] = useState<string | null>(null);
  const [timelines, setTimelines] = useState<Record<string, DotTiming[]>>({});

  const isCurrent = config.type === "current";
  const tunable = isCurrent ? null : (config.type as TunableType);
  const settings = tunable ? config.types[tunable] : null;
  const total = settings ? entranceTotal(settings) : PROD_DURATION_MS;

  const replay = useCallback(() => setReplayKey((k) => k + 1), []);
  const newData = useCallback(() => {
    setConfig((c) => ({ ...c, seed: randomSeed() }));
  }, []);

  const singleDataset = useMemo(
    () => generateDataset(config.dataset, config.seed),
    [config.dataset, config.seed]
  );
  const allDatasets = useMemo(
    () =>
      config.view === "grid"
        ? DATASETS.map((d) => generateDataset(d.id, config.seed))
        : [],
    [config.view, config.seed]
  );

  const onTimeline = useCallback((dataKey: string, timings: DotTiming[]) => {
    setTimelines((prev) => ({ ...prev, [dataKey]: timings }));
  }, []);
  const timelineTimings = useMemo(() => {
    const keys = new Set(singleDataset.series.map((s) => s.key));
    return Object.entries(timelines)
      .filter(([k]) => keys.has(k))
      .flatMap(([, t]) => t);
  }, [singleDataset, timelines]);

  // Auto-replay once knob changes settle.
  // Switching type replays on its own, so only knob edits within a type count.
  const settingsKey = JSON.stringify(settings);
  const [last, setLast] = useState({ type: config.type, key: settingsKey });
  useEffect(() => {
    if (last.type !== config.type) {
      setLast({ type: config.type, key: settingsKey });
      return;
    }
    if (settingsKey === last.key || !autoReplay) {
      return;
    }
    const t = window.setTimeout(() => {
      setLast({ type: config.type, key: settingsKey });
      replay();
    }, AUTO_REPLAY_MS);
    return () => window.clearTimeout(t);
  }, [config.type, settingsKey, last, autoReplay, replay]);

  const setSettings = (patch: Partial<EntranceSettings>) => {
    if (!tunable) {
      return;
    }
    setConfig((c) => ({
      ...c,
      types: { ...c.types, [tunable]: { ...c.types[tunable], ...patch } },
    }));
  };
  const setType = (type: EntranceType) => {
    setConfig((c) => ({ ...c, type }));
    setHold(null);
    replay();
  };

  const refresh = useCallback(async () => {
    const res = await fetch(ENDPOINT);
    if (!res.ok) {
      return;
    }
    const body = (await res.json()) as {
      saved: Saved[];
      presets: ScatterEntranceConfig["types"] | null;
    };
    setSaved(body.saved);
    return body.presets;
  }, []);
  // On load: saved defaults (presets.json) become the starting knobs.
  useEffect(() => {
    refresh().then((presets) => {
      if (presets) {
        setDefaults(presets);
        setConfig((c) => ({ ...c, types: clonePresets(presets) }));
        replay();
      }
    });
  }, [refresh, replay]);

  const save = async () => {
    await navigator.clipboard
      .writeText(JSON.stringify(config, null, 2))
      .catch(() => undefined);
    const res = await fetch(ENDPOINT, {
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

  const saveDefaults = async () => {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ presets: config.types }),
    });
    if (res.ok) {
      const { path } = (await res.json()) as { path: string };
      setDefaults(clonePresets(config.types));
      setStatus(`Defaults for every type → ${path}`);
    } else {
      setStatus("Saving defaults failed");
    }
  };

  const resetType = () => {
    if (tunable) {
      setSettings({ ...defaults[tunable] });
    }
  };

  const apply = (next: ScatterEntranceConfig) => {
    setConfig(next);
    setHold(null);
    replay();
  };

  // Keyboard: R = replay, N = new data, 1–7 = type.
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
      if (key === "r") {
        replay();
      } else if (key === "n") {
        newData();
      } else {
        const type = TYPES[Number(key) - 1];
        if (type) {
          setConfig((c) => ({ ...c, type: type.value }));
          setHold(null);
          replay();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [newData, replay]);

  const stageClass = cn(
    "relative cursor-pointer rounded-xl border p-4",
    stageDark ? "dark bg-neutral-950 text-neutral-100" : "bg-card"
  );
  const chartKey = `${replayKey}-${config.type}-${config.seed}`;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3 border-b pb-3">
        <div className="flex flex-col gap-0.5">
          <h1 className="font-medium text-lg">Scatter entrance lab</h1>
          <p className="text-muted-foreground text-sm">
            Click the chart (or N) for new data, R to replay, 1–7 to switch
            type. Knobs to tweak, Save to keep, Set as defaults to lock each
            type's starting values.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono text-muted-foreground text-xs tabular-nums">
            seed {config.seed}
          </span>
          <Button onClick={newData} size="sm" variant="outline">
            New data
          </Button>
          <Button onClick={replay} size="sm" variant="outline">
            Replay
          </Button>
          <Button onClick={saveDefaults} size="sm" variant="outline">
            Set as defaults
          </Button>
          <Button onClick={save} size="sm">
            Save
          </Button>
        </div>
      </div>
      {status ? (
        <p className="font-mono text-muted-foreground text-xs">{status}</p>
      ) : null}

      <div className="flex flex-col gap-2">
        <PillPicker
          label="Type"
          onChange={setType}
          options={TYPES}
          value={config.type}
        />
        <p className="text-muted-foreground text-xs">
          {TYPE_NOTES[config.type]}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="flex min-w-0 flex-col gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <PillPicker
              label="View"
              onChange={(view) => {
                setConfig((c) => ({ ...c, view }));
                replay();
              }}
              options={[
                { value: "single", label: "Single" },
                { value: "grid", label: "All datasets" },
              ]}
              value={config.view}
            />
            {config.view === "single" ? (
              <PillPicker
                label="Data"
                onChange={(dataset: DatasetId) => {
                  setConfig((c) => ({ ...c, dataset }));
                  replay();
                }}
                options={DATASET_OPTIONS}
                value={config.dataset}
              />
            ) : null}
          </div>

          {config.view === "single" ? (
            // biome-ignore lint/a11y/noNoninteractiveElementInteractions lint/a11y/useKeyWithClickEvents lint/a11y/noStaticElementInteractions: lab stage; the N key does the same
            <div className={stageClass} onClick={newData}>
              <div className="h-[520px] w-full">
                <EntranceChart
                  config={config}
                  dataset={singleDataset}
                  hold={hold}
                  key={chartKey}
                  onTimeline={onTimeline}
                  speed={speed}
                />
              </div>
            </div>
          ) : (
            // biome-ignore lint/a11y/noNoninteractiveElementInteractions lint/a11y/useKeyWithClickEvents lint/a11y/noStaticElementInteractions: lab stage; the N key does the same
            <div
              className={cn(
                stageClass,
                "grid gap-4 md:grid-cols-2 xl:grid-cols-3"
              )}
              onClick={newData}
            >
              {allDatasets.map((dataset) => (
                <div className="flex flex-col gap-1" key={dataset.id}>
                  <span className="font-mono text-[11px] opacity-60">
                    {dataset.label}
                  </span>
                  <div className="h-[240px] w-full">
                    <EntranceChart
                      config={config}
                      dataset={dataset}
                      hold={hold}
                      key={chartKey}
                      speed={speed}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}

          {config.view === "single" && !isCurrent ? (
            <Timeline handoff={total} hold={hold} timings={timelineTimings} />
          ) : null}

          <div className="grid gap-4 rounded-xl border p-4 sm:grid-cols-2">
            <SliderRow
              format={pct}
              label={isCurrent ? "Speed (lab types only)" : "Speed"}
              max={1}
              min={0.1}
              onChange={setSpeed}
              step={0.05}
              value={speed}
            />
            <div className="flex flex-col gap-2">
              <ToggleRow
                checked={hold !== null}
                label="Hold at time (scrub)"
                onChange={(on) => setHold(on ? Math.round(total / 2) : null)}
              />
              {hold === null ? null : (
                <SliderRow
                  format={ms}
                  label="Time"
                  max={total}
                  min={0}
                  onChange={setHold}
                  step={10}
                  value={Math.min(hold, total)}
                />
              )}
            </div>
            <ToggleRow
              checked={autoReplay}
              label="Replay on knob change"
              onChange={setAutoReplay}
            />
            <ToggleRow
              checked={stageDark}
              label="Dark stage"
              onChange={setStageDark}
            />
          </div>
        </div>

        <aside className="flex flex-col gap-4 rounded-xl border p-4">
          {settings ? (
            <>
              <Group
                actions={
                  <Button onClick={resetType} size="xs" variant="ghost">
                    Reset {TYPE_LABELS[config.type].toLowerCase()}
                  </Button>
                }
                title="Order"
              >
                <PillPicker
                  label="Who first"
                  onChange={(order) => setSettings({ order })}
                  options={ORDERS}
                  value={settings.order}
                />
                <PillPicker
                  label="Origin"
                  onChange={(radialOrigin) => setSettings({ radialOrigin })}
                  options={ORIGINS}
                  value={settings.radialOrigin}
                />
                <SliderRow
                  format={pct}
                  label="Order jitter"
                  max={1}
                  min={0}
                  onChange={(orderJitter) => setSettings({ orderJitter })}
                  step={0.05}
                  value={settings.orderJitter}
                />
                <PillPicker
                  label="Stagger"
                  onChange={(staggerShape) => setSettings({ staggerShape })}
                  options={SHAPES}
                  value={settings.staggerShape}
                />
              </Group>
              <Group title="Timing">
                <SliderRow
                  format={ms}
                  label="Spread (stagger window)"
                  max={2500}
                  min={0}
                  onChange={(spread) => setSettings({ spread })}
                  step={50}
                  value={settings.spread}
                />
                <SliderRow
                  format={ms}
                  label="Per-dot duration"
                  max={1600}
                  min={100}
                  onChange={(duration) => setSettings({ duration })}
                  step={20}
                  value={settings.duration}
                />
                <SliderRow
                  format={pct}
                  label="Fade / blur length"
                  max={1}
                  min={0.2}
                  onChange={(fadeRatio) => setSettings({ fadeRatio })}
                  step={0.05}
                  value={settings.fadeRatio}
                />
                <p className="font-mono text-[11px] text-muted-foreground">
                  total {ms(total)}
                </p>
              </Group>
              <Group title="Easing">
                <PillPicker
                  label="Curve"
                  onChange={(easing) => setSettings({ easing })}
                  options={EASINGS}
                  value={settings.easing}
                />
                <SliderRow
                  format={fixed(2)}
                  label="Spring bounce"
                  max={0.6}
                  min={0}
                  onChange={(bounce) => setSettings({ bounce })}
                  step={0.05}
                  value={settings.bounce}
                />
              </Group>
              <Group title="From">
                <SliderRow
                  format={fixed(2)}
                  label="Opacity"
                  max={1}
                  min={0}
                  onChange={(opacityFrom) => setSettings({ opacityFrom })}
                  step={0.05}
                  value={settings.opacityFrom}
                />
                <SliderRow
                  format={px}
                  label="Blur"
                  max={12}
                  min={0}
                  onChange={(blur) => setSettings({ blur })}
                  step={0.5}
                  value={settings.blur}
                />
                <SliderRow
                  format={fixed(2)}
                  label="Scale"
                  max={1.6}
                  min={0}
                  onChange={(scaleFrom) => setSettings({ scaleFrom })}
                  step={0.05}
                  value={settings.scaleFrom}
                />
                <SliderRow
                  format={px}
                  label="Offset Y (+ = below)"
                  max={60}
                  min={-60}
                  onChange={(offsetY) => setSettings({ offsetY })}
                  step={2}
                  value={settings.offsetY}
                />
                <ToggleRow
                  checked={settings.fromBaseline}
                  label="Launch from x-axis"
                  onChange={(fromBaseline) => setSettings({ fromBaseline })}
                />
              </Group>
            </>
          ) : (
            <p className="text-muted-foreground text-sm">
              Production component, no knobs: the shipped bloom, harvested from
              the Fade defaults. Compare it against Fade to check the port.
            </p>
          )}

          <Group title={`Saved (${saved.length})`}>
            {saved.length === 0 ? (
              <p className="text-muted-foreground text-xs">
                Nothing saved yet.
              </p>
            ) : (
              <div className="flex max-h-64 flex-col gap-1 overflow-y-auto">
                {saved.map((s) => (
                  <button
                    className="rounded-md px-2 py-1 text-left font-mono text-[11px] hover:bg-muted"
                    key={s.file}
                    onClick={() => apply(s.config)}
                    type="button"
                  >
                    {TYPE_LABELS[s.config.type]} · seed {s.config.seed}
                    <span className="block text-muted-foreground">
                      {s.file}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </Group>
        </aside>
      </div>
    </div>
  );
}

"use client";

import { type ReactNode, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { ChoiceControl, PillPicker } from "../regression/lab-controls";
import { DATASETS, datasetById } from "./datasets";
import {
  COLORS,
  DEFAULT_SETTINGS,
  ENTRANCES,
  FILLS,
  FORMS,
  isTwoSeries,
  KERNELS,
  MARKS,
  type Mark,
  ORIENTATIONS,
  PATTERNS,
  RULES,
  SCALES,
  settingsToQuery,
  VARIANT_MARKS,
  VARIANTS,
  type Variant,
  type ViolinSettings,
} from "./lab-config";
import { ViolinChart } from "./violin-chart";

function SliderRow({
  label,
  value,
  min,
  max,
  step,
  format = String,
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
        aria-label={label}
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

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 border-b pb-4 last:border-b-0 last:pb-0">
      <h2 className="font-mono text-[11px] text-muted-foreground uppercase tracking-widest">
        {title}
      </h2>
      {children}
    </div>
  );
}

const ms = (v: number) => `${Math.round(v)}ms`;
const times = (v: number) => `${v.toFixed(2)}×`;
const pct = (v: number) => `${Math.round(v * 100)}%`;

const DATASET_OPTIONS = DATASETS.map((d) => ({ value: d.id, label: d.label }));

type Patch = Partial<ViolinSettings>;

const variantPatch = (variant: Variant): Patch => ({
  variant,
  marks: VARIANT_MARKS[variant],
});

export function ViolinLabClient({ initial }: { initial: ViolinSettings }) {
  const [settings, setSettings] = useState(initial);
  const [replay, setReplay] = useState(0);
  const [copied, setCopied] = useState(false);
  const set = (patch: Patch) => setSettings((s) => ({ ...s, ...patch }));

  // The URL always describes what's on the stage.
  useEffect(() => {
    const query = settingsToQuery(settings);
    window.history.replaceState(
      null,
      "",
      query ? `?${query}` : window.location.pathname
    );
  }, [settings]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        target?.closest("input, textarea, [role='slider']")
      ) {
        return;
      }
      const key = event.key.toLowerCase();
      if (key === "r") {
        setReplay((n) => n + 1);
      } else if (key === "b") {
        setSettings((s) => ({
          ...s,
          form: s.form === "box" ? "violin" : "box",
        }));
      } else if (key === "n") {
        setSettings((s) => ({ ...s, seed: s.seed + 1 }));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const copyLink = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  const toggleMark = (mark: Mark) => {
    const on = settings.marks.includes(mark);
    // Points and sticks are two ways to draw the same samples.
    const rival: Partial<Record<Mark, Mark>> = {
      points: "sticks",
      sticks: "points",
    };
    const kept = settings.marks.filter(
      (m) => m !== mark && (on || m !== rival[mark])
    );
    set({ marks: on ? kept : [...kept, mark] });
  };

  // A new dataset or series layout starts over; everything else morphs.
  const chartKey = [
    settings.dataset,
    settings.orientation,
    isTwoSeries(settings.variant) ? "two" : "one",
  ].join("-");

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px] xl:gap-8">
      <div className="flex min-w-0 flex-col gap-4">
        <h1 className="sr-only">Violin lab</h1>
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <PillPicker
            label="Data"
            onChange={(id) => set({ dataset: id })}
            options={DATASET_OPTIONS}
            value={settings.dataset}
          />
          <div className="flex items-center gap-1.5">
            <Button
              onClick={() => setReplay((n) => n + 1)}
              size="xs"
              title="R"
              variant="outline"
            >
              Replay
            </Button>
            <Button
              onClick={() => set({ seed: settings.seed + 1 })}
              size="xs"
              title="N"
              variant="outline"
            >
              New samples
            </Button>
            <Button onClick={copyLink} size="xs" variant="outline">
              {copied ? "Copied" : "Copy link"}
            </Button>
          </div>
        </div>

        <section
          aria-label="Stage"
          className="flex flex-col gap-4 rounded-xl border p-2 sm:p-5"
          data-lab-stage
        >
          <div className="flex flex-wrap items-center justify-between gap-3 px-1 pt-1 sm:p-0">
            <SeriesLegend settings={settings} />
            <ChoiceControl
              label=""
              onChange={(form) => set({ form })}
              options={FORMS}
              value={settings.form}
            />
          </div>
          <div className="h-[380px] sm:h-[460px] xl:h-[540px]">
            <ViolinChart
              className="h-full"
              key={chartKey}
              replay={replay}
              settings={settings}
            />
          </div>
        </section>
        <p className="text-muted-foreground text-xs">
          Move along a violin to read it at any value. Arrow keys work too once
          the chart has focus.
        </p>
      </div>

      <aside
        aria-label="Controls"
        className="flex flex-col gap-4 self-start rounded-xl border p-4 lg:sticky lg:top-6 lg:row-span-2 lg:max-h-[calc(100dvh-3rem)] lg:overflow-y-auto"
      >
        <Group title="Shape">
          <PillPicker
            label="Type"
            onChange={(variant) => set(variantPatch(variant))}
            options={VARIANTS}
            value={settings.variant}
          />
          <PillPicker
            label="Axis"
            onChange={(orientation) => set({ orientation })}
            options={ORIENTATIONS}
            value={settings.orientation}
          />
          <MarksPicker marks={settings.marks} onToggle={toggleMark} />
        </Group>
        <Group title="Density">
          <PillPicker
            label="Rule"
            onChange={(rule) => set({ rule })}
            options={RULES}
            value={settings.rule}
          />
          <SliderRow
            format={times}
            label="Bandwidth"
            max={3}
            min={0.2}
            onChange={(adjust) => set({ adjust })}
            step={0.05}
            value={settings.adjust}
          />
          <SliderRow
            format={(v) => (v === 0 ? "trimmed" : `${v} bw`)}
            label="Tail past the data"
            max={3}
            min={0}
            onChange={(cut) => set({ cut })}
            step={0.25}
            value={settings.cut}
          />
          <PillPicker
            label="Widths"
            onChange={(scale) => set({ scale })}
            options={SCALES}
            value={settings.scale}
          />
          <PillPicker
            label="Kernel"
            onChange={(kernel) => set({ kernel })}
            options={KERNELS}
            value={settings.kernel}
          />
        </Group>
        <Group title="Look">
          <PillPicker
            label="Fill"
            onChange={(fill) => set({ fill })}
            options={FILLS}
            value={settings.fill}
          />
          {settings.fill === "pattern" ? (
            <PillPicker
              label="Pattern"
              onChange={(pattern) => set({ pattern })}
              options={PATTERNS}
              value={settings.pattern}
            />
          ) : null}
          <PillPicker
            label="Colour"
            onChange={(color) => set({ color })}
            options={COLORS}
            value={settings.color}
          />
          <SliderRow
            format={pct}
            label="Gap between rows"
            max={0.8}
            min={0}
            onChange={(gap) => set({ gap })}
            step={0.05}
            value={settings.gap}
          />
          <ToggleRow
            checked={settings.fitAxis}
            label="Fit axis to the data"
            onChange={(fitAxis) => set({ fitAxis })}
          />
          <ToggleRow
            checked={settings.crossSection}
            label="Cross-section on hover"
            onChange={(crossSection) => set({ crossSection })}
          />
        </Group>
        <Group title="Motion">
          <PillPicker
            label="Enter"
            onChange={(entrance) => set({ entrance })}
            options={ENTRANCES}
            value={settings.entrance}
          />
          <SliderRow
            format={ms}
            label="Entrance"
            max={3000}
            min={200}
            onChange={(duration) => set({ duration })}
            step={50}
            value={settings.duration}
          />
          <SliderRow
            format={ms}
            label="Morph"
            max={3000}
            min={100}
            onChange={(morph) => set({ morph })}
            step={50}
            value={settings.morph}
          />
        </Group>
        <Button
          onClick={() =>
            setSettings((s) => ({ ...DEFAULT_SETTINGS, dataset: s.dataset }))
          }
          size="xs"
          variant="ghost"
        >
          Reset
        </Button>
      </aside>
      <VariantGallery onOpen={set} settings={settings} />
    </div>
  );
}

/** Names the two series on split and grouped charts; the measure otherwise. */
function SeriesLegend({ settings }: { settings: ViolinSettings }) {
  const dataset = datasetById(settings.dataset);
  if (!isTwoSeries(settings.variant)) {
    return (
      <span className="text-muted-foreground text-xs">{dataset.measure}</span>
    );
  }
  const mono = settings.color === "mono";
  const swatches = [
    { label: dataset.series[1], color: "var(--chart-4)", monoOpacity: 0.38 },
    { label: dataset.series[0], color: "var(--chart-1)", monoOpacity: 0.72 },
  ];
  return (
    <ul className="flex items-center gap-4 text-muted-foreground text-xs">
      {swatches.map(({ label, color, monoOpacity }) => (
        <li className="flex items-center gap-1.5" key={label}>
          <span
            className="size-2 rounded-full"
            style={{
              backgroundColor: mono ? "var(--foreground)" : color,
              opacity: mono ? monoOpacity : 1,
            }}
          />
          {label}
        </li>
      ))}
    </ul>
  );
}

function MarksPicker({
  marks,
  onToggle,
}: {
  marks: Mark[];
  onToggle: (mark: Mark) => void;
}) {
  return (
    <div className="flex items-start gap-2">
      <span className="pt-1 text-muted-foreground text-xs">Marks</span>
      {/* biome-ignore lint/a11y/useSemanticElements: pill buttons, not a form fieldset */}
      <div aria-label="Marks" className="flex flex-wrap gap-1.5" role="group">
        {MARKS.map(({ value, label }) => (
          <Button
            aria-pressed={marks.includes(value)}
            key={value}
            onClick={() => onToggle(value)}
            size="xs"
            variant={marks.includes(value) ? "default" : "outline"}
          >
            {label}
          </Button>
        ))}
      </div>
    </div>
  );
}

interface GalleryItem {
  title: string;
  ratio: number;
  patch: Patch;
}

/** Rows of charts at one height each, so ratios can be compared. */
const GALLERY: GalleryItem[][] = [
  [
    {
      title: "Box plot, as shipped",
      ratio: 4 / 3,
      patch: { form: "box", variant: "full" },
    },
    {
      title: "Violin",
      ratio: 4 / 3,
      patch: { variant: "full", marks: ["box"] },
    },
  ],
  [
    {
      title: "Raincloud",
      ratio: 1,
      patch: {
        variant: "raincloud",
        orientation: "horizontal",
        marks: ["box", "points"],
      },
    },
    {
      title: "Split",
      ratio: 3 / 2,
      patch: { variant: "split", marks: ["quartiles"] },
    },
  ],
  [
    {
      title: "Grouped",
      ratio: 3 / 2,
      patch: { variant: "grouped", marks: ["box"] },
    },
    {
      title: "Half, outline",
      ratio: 5 / 4,
      patch: { variant: "half", marks: ["quartiles"], fill: "outline" },
    },
  ],
  [
    {
      title: "Pattern, median dot",
      ratio: 3 / 4,
      patch: {
        variant: "full",
        orientation: "horizontal",
        fill: "pattern",
        marks: ["dot"],
      },
    },
    {
      title: "Per-row colour, points",
      ratio: 4 / 3,
      patch: { variant: "full", color: "rows", marks: ["points"] },
    },
  ],
  [
    {
      title: "Monochrome, solid",
      ratio: 21 / 9,
      patch: {
        variant: "full",
        color: "mono",
        fill: "solid",
        marks: ["dot"],
      },
    },
  ],
];

/** The same data in every variant; a title opens that one on the stage. */
function VariantGallery({
  settings,
  onOpen,
}: {
  settings: ViolinSettings;
  onOpen: (patch: Patch) => void;
}) {
  const base: ViolinSettings = {
    ...DEFAULT_SETTINGS,
    dataset: settings.dataset,
    seed: settings.seed,
    fitAxis: settings.fitAxis,
  };
  const open = (patch: Patch) => {
    onOpen({
      ...DEFAULT_SETTINGS,
      dataset: settings.dataset,
      seed: settings.seed,
      fitAxis: settings.fitAxis,
      ...patch,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  return (
    <section
      aria-label="Variants"
      className="flex min-w-0 flex-col gap-8 border-t pt-8"
    >
      {GALLERY.map((row) => (
        <div
          className="flex flex-col gap-8 md:flex-row"
          key={row.map((item) => item.title).join()}
        >
          {row.map(({ title, ratio, patch }) => (
            <figure
              className="flex min-w-0 flex-col gap-2 md:basis-0"
              key={title}
              style={{ flexGrow: ratio }}
            >
              <figcaption>
                <button
                  className="text-muted-foreground text-xs underline-offset-4 hover:text-foreground hover:underline"
                  onClick={() => open(patch)}
                  type="button"
                >
                  {title}
                </button>
              </figcaption>
              <ViolinChart
                aspectRatio={String(ratio)}
                compact
                key={`${settings.dataset}-${title}`}
                settings={{ ...base, ...patch }}
              />
            </figure>
          ))}
        </div>
      ))}
    </section>
  );
}

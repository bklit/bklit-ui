"use client";

import { Icon } from "@bklitui/icons";
import { publicChartImports } from "@bklitui/studio/public-chart-imports";
import {
  PARTICLE_REVEAL_PRESETS,
  type ParticleRevealSettings,
} from "@bklitui/ui/charts";
import { useState } from "react";
import { useCustomize } from "@/components/docs/customize/customize-context";
import { CustomizePanel } from "@/components/docs/customize/customize-panel";
import type {
  CustomizeControl,
  CustomizeValue,
  CustomizeValues,
} from "@/components/docs/customize/types";
import {
  PARTICLE_CHART_PRESET,
  type ParticleChartKind,
  ParticleRevealChart,
} from "@/components/effects/particle-reveal-chart";
import { useInViewOnce } from "@/lib/use-in-view-once";

/** Settings with a control in the preview's panel. */
const KNOBS = [
  "density",
  "leadIn",
  "spread",
  "swirl",
  "heat",
  "twinkle",
  "trail",
] as const;
type Knob = (typeof KNOBS)[number];

const PALETTES = {
  ember: ["#ff4d1a", "#ff9a3d", "#ffcf6b", "#fff1c9"],
  ice: ["#2b7fff", "#5cc8ff", "#3aa0ff", "#c8f0ff"],
  aurora: ["#22d3a6", "#3aa0ff", "#9575ff", "#ff8fb8"],
  gold: ["#c8891a", "#ffd45e", "#f2a91f", "#ffe9a3"],
} as const;
type Palette = "mark" | keyof typeof PALETTES;

interface DemoValues extends CustomizeValues, Record<Knob, number> {
  chart: ParticleChartKind;
  palette: Palette;
}

function presetKnobs(chart: ParticleChartKind) {
  const preset = PARTICLE_REVEAL_PRESETS[PARTICLE_CHART_PRESET[chart]];
  return Object.fromEntries(
    KNOBS.map((knob) => [knob, preset[knob]])
  ) as Record<Knob, number>;
}

const DEFAULTS: DemoValues = {
  chart: "donut",
  palette: "mark",
  ...presetKnobs("donut"),
};

const CONTROLS: CustomizeControl[] = [
  {
    type: "select",
    key: "chart",
    label: "Chart",
    options: [
      { value: "donut", label: "Donut" },
      { value: "ticks", label: "Ticks" },
      { value: "ring", label: "Rings" },
      { value: "bars", label: "Radial bars" },
      { value: "dots", label: "Radial dots" },
      { value: "area", label: "Radial area" },
      { value: "funnel", label: "Funnel" },
    ],
  },
  {
    type: "color",
    key: "palette",
    label: "Particle colours",
    options: [
      {
        value: "mark",
        label: "Same as the chart",
        colors: ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)"],
      },
      ...Object.entries(PALETTES).map(([value, colors]) => ({
        value,
        label: value.charAt(0).toUpperCase() + value.slice(1),
        colors,
      })),
    ],
  },
  {
    type: "slider",
    key: "density",
    label: "Density",
    min: 0.1,
    max: 2,
    step: 0.1,
  },
  {
    type: "slider",
    key: "leadIn",
    label: "Lead-in",
    min: 0,
    max: 1000,
    step: 20,
    suffix: "ms",
  },
  {
    type: "slider",
    key: "spread",
    label: "Spread",
    min: 0,
    max: 300,
    step: 5,
    suffix: "px",
  },
  { type: "slider", key: "swirl", label: "Swirl", min: -3, max: 3, step: 0.1 },
  { type: "slider", key: "heat", label: "Heat", min: 0, max: 1, step: 0.05 },
  {
    type: "slider",
    key: "twinkle",
    label: "Twinkle",
    min: 0,
    max: 1,
    step: 0.05,
  },
  {
    type: "slider",
    key: "trail",
    label: "Trail",
    min: 0,
    max: 200,
    step: 5,
    suffix: "px",
  },
];

/** Only the settings that differ from the chart's own preset. */
function changedSettings(values: DemoValues): Partial<ParticleRevealSettings> {
  const preset = presetKnobs(values.chart);
  return {
    ...Object.fromEntries(
      KNOBS.filter((knob) => values[knob] !== preset[knob]).map((knob) => [
        knob,
        values[knob],
      ])
    ),
    ...(values.palette !== "mark" && { colors: PALETTES[values.palette] }),
  };
}

const SNIPPETS: Record<
  ParticleChartKind,
  { imports: string[]; lines: string[] }
> = {
  donut: {
    imports: ["PieChart", "PieSlice"],
    lines: [
      "<PieChart data={data} innerRadius={70}>",
      "  {data.map((d, i) => <PieSlice index={i} key={d.label} />)}",
      "</PieChart>",
    ],
  },
  ticks: {
    imports: ["PieChart", "PieTicks"],
    lines: [
      "<PieChart data={data} innerRadius={82}>",
      "  <PieTicks />",
      "</PieChart>",
    ],
  },
  ring: {
    imports: ["RingChart", "Ring"],
    lines: [
      "<RingChart data={data}>",
      "  {data.map((d, i) => <Ring index={i} key={d.label} />)}",
      "</RingChart>",
    ],
  },
  bars: {
    imports: ["RadialChart", "RadialAxis", "RadialBar"],
    lines: [
      "<RadialChart data={data} series={series}>",
      "  <RadialAxis />",
      "  <RadialBar />",
      "</RadialChart>",
    ],
  },
  dots: {
    imports: ["RadialChart", "RadialAxis", "RadialDotBar"],
    lines: [
      "<RadialChart data={data} series={series}>",
      "  <RadialAxis />",
      "  <RadialDotBar />",
      "</RadialChart>",
    ],
  },
  area: {
    imports: ["RadialChart", "RadialAxis", "RadialArea"],
    lines: [
      "<RadialChart data={data} series={series}>",
      "  <RadialAxis />",
      "  <RadialArea />",
      "</RadialChart>",
    ],
  },
  funnel: { imports: ["FunnelChart"], lines: ["<FunnelChart data={data} />"] },
};

function snippet(values: DemoValues) {
  const { imports, lines } = SNIPPETS[values.chart];
  const props = Object.entries(changedSettings(values)).map(
    ([key, value]) => `${key}={${JSON.stringify(value).replaceAll(",", ", ")}}`
  );
  const open =
    props.length > 2
      ? ["<ParticleReveal", ...props.map((prop) => `  ${prop}`), ">"]
      : [`<${["ParticleReveal", ...props].join(" ")}>`];
  return `${publicChartImports([...imports, "ParticleReveal"])}\n\n${[
    ...open,
    ...lines.map((line) => `  ${line}`),
    "</ParticleReveal>",
  ].join("\n")}\n`;
}

/** Top preview of the particle reveal docs: the chart side. */
export function ParticleRevealDemo() {
  const { values, replay } = useCustomize(DEFAULTS);
  return (
    <div className="flex w-full items-center justify-center">
      <ParticleRevealChart
        key={`${replay}-${values.chart}-${values.palette}`}
        kind={values.chart}
        settings={changedSettings(values)}
      />
    </div>
  );
}

/** Each chart has its own preset, so picking one also loads its settings. */
function changeWithPreset(
  key: string,
  value: CustomizeValue,
  set: (key: string, value: CustomizeValue) => void
) {
  set(key, value);
  if (key === "chart") {
    for (const [knob, preset] of Object.entries(
      presetKnobs(value as ParticleChartKind)
    )) {
      set(knob, preset);
    }
  }
}

/** Top preview of the particle reveal docs: the "Customize" side. */
export function ParticleRevealControls() {
  return (
    <CustomizePanel
      code={snippet}
      controls={CONTROLS}
      defaults={DEFAULTS}
      onChange={changeWithPreset}
      onReset={({ reset, set, values }) => {
        reset();
        changeWithPreset("chart", values.chart, set);
      }}
    />
  );
}

/** One chart with a replay button, for the section on each chart's page. */
export function ParticleRevealExample({ kind }: { kind: ParticleChartKind }) {
  const [run, setRun] = useState(0);
  const { ref, inView } = useInViewOnce({ rootMargin: "0px", threshold: 0.35 });
  return (
    <div
      className="relative flex min-h-64 w-full items-center justify-center lg:min-h-80"
      ref={ref}
    >
      {inView ? <ParticleRevealChart key={run} kind={kind} /> : null}
      <button
        aria-label="Replay the particle reveal"
        className="absolute -top-4 -right-4 z-20 grid size-11 cursor-pointer place-items-center rounded-lg text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2"
        onClick={() => setRun((n) => n + 1)}
        title="Replay animation"
        type="button"
      >
        <Icon name="IconArrowRotateClockwise" size={16} />
      </button>
    </div>
  );
}

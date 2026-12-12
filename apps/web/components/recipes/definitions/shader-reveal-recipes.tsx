"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  BarXAxis,
  ChartShaderReveal,
  ChartTooltip,
  Grid,
  Line,
  LineChart,
  RadarArea,
  RadarAxis,
  RadarChart,
  RadarGrid,
  RadarLabels,
  Ring,
  RingCenter,
  RingChart,
  ShaderReveal,
  ShaderStage,
  XAxis,
} from "@bklitui/ui/charts";
import { useTheme } from "next-themes";
import type { Recipe } from "@/lib/recipes/types";
import {
  recipeDailyData,
  recipeDeploymentData,
  recipeIncidentData,
  recipeRadarData,
  recipeRadarMetrics,
  recipeRingData,
  recipeTrafficData,
} from "../recipe-data";
import { BAR_MARGIN, RADIAL_SHELL_CLASS } from "./shared";

/**
 * The light is additive: `plus-lighter` on dark surfaces, premultiplied
 * `normal` on light ones (where adding light to white would vanish).
 */
function useShaderBlend() {
  const { resolvedTheme } = useTheme();
  return resolvedTheme === "dark" ? "plus-lighter" : "normal";
}

/** Shared snippet lines: pick the blend from the theme. */
const BLEND_SOURCE = `  // Light adds up on dark surfaces; on light ones it paints normally.
  const { resolvedTheme } = useTheme();
  const blend = resolvedTheme === "dark" ? "plus-lighter" : "normal";`;

const BLEND_STEP =
  'Read the theme with `useTheme()` from `next-themes` and pass `blend={resolvedTheme === "dark" ? "plus-lighter" : "normal"}` — the light is additive, so on a white surface it has to paint normally to show.';

const RADAR_SHELL_CLASS =
  "mx-auto aspect-square w-full max-w-[300px] md:max-w-[360px]";

/* -------------------------------------------------------------------------- */
/* Aurora sweep — two-series area hero                                        */
/* -------------------------------------------------------------------------- */

function AuroraSweepArea() {
  const blend = useShaderBlend();
  return (
    <AreaChart data={recipeDailyData}>
      <Grid horizontal />
      <Area
        dataKey="visitors"
        fadeBottom={100}
        fillOpacity={0.22}
        strokeWidth={2}
      />
      <Area
        dataKey="previous"
        fadeBottom={100}
        fill="var(--chart-line-secondary)"
        fillOpacity={0.14}
        stroke="var(--chart-line-secondary)"
      />
      <XAxis />
      <ChartTooltip />
      <ChartShaderReveal
        affect={{ grid: true }}
        blend={blend}
        fx={{ coreWhite: 0.35 }}
        palette="series"
      />
    </AreaChart>
  );
}

export const auroraSweep: Recipe = {
  id: "aurora-sweep",
  title: "Aurora sweep",
  category: "shaders",
  description:
    "A hero area chart whose entrance is carried by a soft aurora in each series' own colour.",
  look: "a two-series area chart (this period over last period) with soft fills that fade to the baseline. As the chart reveals left to right, a glowing aurora rides the leading edge — each series lit in its own colour with a slightly white-hot core — and briefly brushes the horizontal grid lines as it passes. Once revealed the chart is calm; hovering wakes a pool of the same light around the pointer.",
  charts: [
    {
      id: "area",
      label: "Area",
      rootComponent: "AreaChart",
      Preview: AuroraSweepArea,
      install: ["area-chart", "shader-reveal"],
      steps: [
        "Give the chart two `<Area>` series: the current one with `fadeBottom={100}`, `fillOpacity={0.22}`, `strokeWidth={2}`; the comparison with `fill` and `stroke` set to `var(--chart-line-secondary)`, `fadeBottom={100}` and `fillOpacity={0.14}`. Keep a `<Grid horizontal />`.",
        'Add `<ChartShaderReveal palette="series" fx={{ coreWhite: 0.35 }} affect={{ grid: true }} />` (from `@/components/charts/shader-reveal`) as the **last** child of `<AreaChart>` — `palette="series"` lights each area in its own stroke colour, `affect.grid` lets the sweep brush the grid.',
        BLEND_STEP,
      ],
      code: `"use client";

import { useTheme } from "next-themes";
import { Area, AreaChart } from "@/components/charts/area-chart";
import { Grid } from "@/components/charts/grid";
import { ChartShaderReveal } from "@/components/charts/shader-reveal";
import { ChartTooltip } from "@/components/charts/tooltip";
import { XAxis } from "@/components/charts/x-axis";

export function VisitorsHero({
  data,
}: {
  data: { date: Date; visitors: number; previous: number }[];
}) {
${BLEND_SOURCE}

  return (
    <AreaChart data={data}>
      <Grid horizontal />
      <Area
        dataKey="visitors"
        fadeBottom={100}
        fillOpacity={0.22}
        strokeWidth={2}
      />
      <Area
        dataKey="previous"
        fadeBottom={100}
        fill="var(--chart-line-secondary)"
        fillOpacity={0.14}
        stroke="var(--chart-line-secondary)"
      />
      <XAxis />
      <ChartTooltip />
      <ChartShaderReveal
        affect={{ grid: true }}
        blend={blend}
        fx={{ coreWhite: 0.35 }}
        palette="series"
      />
    </AreaChart>
  );
}
`,
    },
  ],
};

/* -------------------------------------------------------------------------- */
/* Electric line — ops / real-time metric                                     */
/* -------------------------------------------------------------------------- */

function ElectricTrafficLine() {
  const blend = useShaderBlend();
  return (
    <LineChart data={recipeTrafficData}>
      <Grid horizontal />
      <Line dataKey="requests" strokeWidth={2} />
      <XAxis />
      <ChartTooltip />
      <ChartShaderReveal
        blend={blend}
        effect="electric"
        fill={false}
        fx={{ bolts: 3, lead: 120, bloom: 0.65 }}
        hoverRadius={120}
        intensity={0.45}
        palette="ember"
      />
    </LineChart>
  );
}

export const electricLine: Recipe = {
  id: "electric-line",
  title: "Electric line",
  category: "shaders",
  description:
    "Arcs of current race ahead of the line as it draws — made for traffic and throughput.",
  look: "a single line of API requests per day on a quiet horizontal grid. As the line draws in, a few jagged bolts crackle ahead of the tip and along the stroke — white-hot cores with a restrained ember bloom — then settle. Hovering the line wakes a wider pool of current around the pointer, so scrubbing the tooltip feels live.",
  charts: [
    {
      id: "line",
      label: "Line",
      rootComponent: "LineChart",
      Preview: ElectricTrafficLine,
      install: ["line-chart", "shader-reveal"],
      steps: [
        "Keep one `<Line>` with `strokeWidth={2}`, `<Grid horizontal />`, `<XAxis />` and `<ChartTooltip />`.",
        'Add `<ChartShaderReveal effect="electric" fill={false} />` (from `@/components/charts/shader-reveal`) as the last child of `<LineChart>` — `fill={false}` because a line has no area to light.',
        'Tune it for a live feel: `fx={{ bolts: 3, lead: 120, bloom: 0.65 }}` (fewer bolts, reaching further ahead of the tip, a soft bloom), `hoverRadius={120}`, and a restrained ember: `palette="ember"` with `intensity={0.45}`.',
        BLEND_STEP,
      ],
      code: `"use client";

import { useTheme } from "next-themes";
import { Grid } from "@/components/charts/grid";
import { Line, LineChart } from "@/components/charts/line-chart";
import { ChartShaderReveal } from "@/components/charts/shader-reveal";
import { ChartTooltip } from "@/components/charts/tooltip";
import { XAxis } from "@/components/charts/x-axis";

export function RequestsChart({
  data,
}: {
  data: { date: Date; requests: number }[];
}) {
${BLEND_SOURCE}

  return (
    <LineChart data={data}>
      <Grid horizontal />
      <Line dataKey="requests" strokeWidth={2} />
      <XAxis />
      <ChartTooltip />
      <ChartShaderReveal
        blend={blend}
        effect="electric"
        fill={false}
        fx={{ bolts: 3, lead: 120, bloom: 0.65 }}
        hoverRadius={120}
        intensity={0.45}
        palette="ember"
      />
    </LineChart>
  );
}
`,
    },
  ],
};

/* -------------------------------------------------------------------------- */
/* Halftone ember — printed-heat area                                         */
/* -------------------------------------------------------------------------- */

function HalftoneEmberArea() {
  const blend = useShaderBlend();
  return (
    <AreaChart data={recipeDeploymentData}>
      <Area
        dataKey="deployments"
        fadeBottom={100}
        fillOpacity={0.18}
        strokeWidth={2}
      />
      <XAxis />
      <ChartTooltip />
      <ChartShaderReveal
        blend={blend}
        halftone={4}
        hoverRadius={140}
        palette="ember"
        wash={0.9}
      />
    </AreaChart>
  );
}

export const halftoneEmber: Recipe = {
  id: "halftone-ember",
  title: "Halftone ember",
  category: "shaders",
  description:
    "Ember light screened into fine halftone dots — a printed, risograph take on a growth curve.",
  look: "a gridless area chart of a steep growth curve. The reveal sweeps left to right as a band of orange, rose and gold light broken into a fine 4px halftone dot screen, washing through the whole fill rather than only the edge, then cooling off. Hovering lights a wide halftone pool under the pointer.",
  charts: [
    {
      id: "area",
      label: "Area",
      rootComponent: "AreaChart",
      Preview: HalftoneEmberArea,
      install: ["area-chart", "shader-reveal"],
      steps: [
        "Remove the `<Grid />` so the dots are the only texture; give the `<Area>` `fadeBottom={100}`, `fillOpacity={0.18}` and `strokeWidth={2}`.",
        'Add `<ChartShaderReveal palette="ember" halftone={4} wash={0.9} hoverRadius={140} />` (from `@/components/charts/shader-reveal`) as the last child of `<AreaChart>` — `halftone` is the dot cell in px, `wash` pushes the light through the fill.',
        BLEND_STEP,
      ],
      code: `"use client";

import { useTheme } from "next-themes";
import { Area, AreaChart } from "@/components/charts/area-chart";
import { ChartShaderReveal } from "@/components/charts/shader-reveal";
import { ChartTooltip } from "@/components/charts/tooltip";
import { XAxis } from "@/components/charts/x-axis";

export function DeploymentsChart({
  data,
}: {
  data: { date: Date; deployments: number }[];
}) {
${BLEND_SOURCE}

  return (
    <AreaChart data={data}>
      <Area
        dataKey="deployments"
        fadeBottom={100}
        fillOpacity={0.18}
        strokeWidth={2}
      />
      <XAxis />
      <ChartTooltip />
      <ChartShaderReveal
        blend={blend}
        halftone={4}
        hoverRadius={140}
        palette="ember"
        wash={0.9}
      />
    </AreaChart>
  );
}
`,
    },
  ],
};

/* -------------------------------------------------------------------------- */
/* Glitch incidents — stacked error bars                                      */
/* -------------------------------------------------------------------------- */

const CLIENT_ERROR_COLOR = "#f59e0b";
const SERVER_ERROR_COLOR = "#f43f5e";

function GlitchIncidentBars() {
  const blend = useShaderBlend();
  return (
    <ShaderStage>
      <BarChart
        data={recipeIncidentData}
        margin={BAR_MARGIN}
        stacked
        stackGap={2}
        xDataKey="hour"
      >
        <Grid horizontal />
        <Bar dataKey="clientErrors" fill={CLIENT_ERROR_COLOR} lineCap={3} />
        <Bar dataKey="serverErrors" fill={SERVER_ERROR_COLOR} lineCap={3} />
        <BarXAxis />
        <ChartTooltip />
        <ShaderReveal
          blend={blend}
          effect="glitch"
          fx={{ tear: 40, split: 6, rate: 10 }}
          palette="ember"
        />
      </BarChart>
    </ShaderStage>
  );
}

export const glitchIncidents: Recipe = {
  id: "glitch-incidents",
  title: "Glitch incidents",
  category: "shaders",
  description:
    "Error bars that tear and split as they rise — an incident chart that looks like one.",
  look: "stacked hourly bars of 4xx (amber) and 5xx (rose) errors across a working day, with a clear spike at 14:00. As the bars grow, rows of the chart tear sideways with a red/cyan channel split and faint scanlines, then snap back clean. Hovering a bar re-triggers a small glitch around the pointer. Where the browser can draw HTML into canvas the bars' own pixels tear; elsewhere the glitch is drawn as light over the bars.",
  charts: [
    {
      id: "bar",
      label: "Bar",
      rootComponent: "BarChart",
      Preview: GlitchIncidentBars,
      install: ["bar-chart", "shader-reveal"],
      steps: [
        'Stack two series on `<BarChart stacked stackGap={2}>`: `<Bar dataKey="clientErrors" fill="#f59e0b" lineCap={3} />` and `<Bar dataKey="serverErrors" fill="#f43f5e" lineCap={3} />`.',
        'Add `<ShaderReveal effect="glitch" palette="ember" fx={{ tear: 40, split: 6, rate: 10 }} />` (from `@/components/charts/shader-reveal`) as the last child of `<BarChart>` — a gentler tear and split than the defaults, so the chart stays readable.',
        'Wrap the whole `<BarChart>` in `<ShaderStage>` (same import). Glitch moves pixels, so in the default `mode="auto"` it captures the chart into the shader where html-in-canvas exists, and falls back to a light overlay everywhere else.',
        BLEND_STEP,
      ],
      code: `"use client";

import { useTheme } from "next-themes";
import { Bar } from "@/components/charts/bar";
import { BarChart } from "@/components/charts/bar-chart";
import { BarXAxis } from "@/components/charts/bar-x-axis";
import { Grid } from "@/components/charts/grid";
import { ShaderReveal, ShaderStage } from "@/components/charts/shader-reveal";
import { ChartTooltip } from "@/components/charts/tooltip";

export function ErrorRateChart({
  data,
}: {
  data: { hour: string; clientErrors: number; serverErrors: number }[];
}) {
${BLEND_SOURCE}

  return (
    // The stage lets glitch tear the chart's own pixels where supported.
    <ShaderStage>
      <BarChart
        data={data}
        margin={{ top: 8, right: 8, bottom: 40, left: 8 }}
        stacked
        stackGap={2}
        xDataKey="hour"
      >
        <Grid horizontal />
        <Bar dataKey="clientErrors" fill="#f59e0b" lineCap={3} />
        <Bar dataKey="serverErrors" fill="#f43f5e" lineCap={3} />
        <BarXAxis />
        <ChartTooltip />
        <ShaderReveal
          blend={blend}
          effect="glitch"
          fx={{ tear: 40, split: 6, rate: 10 }}
          palette="ember"
        />
      </BarChart>
    </ShaderStage>
  );
}
`,
    },
  ],
};

/* -------------------------------------------------------------------------- */
/* Matrix rings — digital rain through a ring chart                           */
/* -------------------------------------------------------------------------- */

function MatrixRingChart() {
  const blend = useShaderBlend();
  return (
    <div className={RADIAL_SHELL_CLASS}>
      <RingChart data={recipeRingData}>
        {recipeRingData.map((item, index) => (
          <Ring index={index} key={item.label} />
        ))}
        <RingCenter defaultLabel="Sessions" />
        <ShaderReveal
          blend={blend}
          effect="matrix"
          fx={{ cell: 7, tail: 10 }}
          palette="series"
        />
      </RingChart>
    </div>
  );
}

export const matrixRings: Recipe = {
  id: "matrix-rings",
  title: "Matrix rings",
  category: "shaders",
  description:
    "Digital rain falls through each ring as it sweeps round, tinted in the ring's own colour.",
  look: "a concentric ring chart of sessions by channel with the total in the centre. As each ring sweeps round, small glyphs rain down through it in that ring's own colour, leaving short trails that fade as the ring settles. Hovering a ring starts the rain again under the pointer.",
  charts: [
    {
      id: "ring",
      label: "Ring",
      rootComponent: "RingChart",
      Preview: MatrixRingChart,
      install: ["ring-chart", "shader-reveal"],
      steps: [
        'Keep one `<Ring index={i} />` per datum (each datum has a `color`) and a `<RingCenter defaultLabel="…" />`.',
        'Add `<ShaderReveal effect="matrix" palette="series" fx={{ cell: 7, tail: 10 }} />` (from `@/components/charts/shader-reveal`) as the last child of `<RingChart>` — `palette="series"` tints the rain with each ring\'s colour; `cell` is the glyph size in px.',
        BLEND_STEP,
      ],
      code: `"use client";

import { useTheme } from "next-themes";
import { Ring } from "@/components/charts/ring";
import { RingCenter } from "@/components/charts/ring-center";
import { RingChart } from "@/components/charts/ring-chart";
import { ShaderReveal } from "@/components/charts/shader-reveal";

export function SessionsRing({
  data,
}: {
  data: { label: string; value: number; maxValue: number; color: string }[];
}) {
${BLEND_SOURCE}

  return (
    <div className="mx-auto aspect-square w-full max-w-[280px]">
      <RingChart data={data}>
        {data.map((item, index) => (
          <Ring index={index} key={item.label} />
        ))}
        <RingCenter defaultLabel="Sessions" />
        <ShaderReveal
          blend={blend}
          effect="matrix"
          fx={{ cell: 7, tail: 10 }}
          palette="series"
        />
      </RingChart>
    </div>
  );
}
`,
    },
  ],
};

/* -------------------------------------------------------------------------- */
/* Radar strings — vibrating strands over a release comparison                */
/* -------------------------------------------------------------------------- */

function RadarStringsChart() {
  const blend = useShaderBlend();
  return (
    <div className={RADAR_SHELL_CLASS}>
      <RadarChart
        data={recipeRadarData}
        margin={44}
        metrics={recipeRadarMetrics}
      >
        <RadarGrid />
        <RadarAxis />
        <RadarLabels fontSize={10} offset={14} />
        {recipeRadarData.map((item, index) => (
          <RadarArea index={index} key={item.label} />
        ))}
        <ShaderReveal
          blend={blend}
          effect="strings"
          fx={{ count: 6, crossFlash: 2 }}
          palette="aurora"
        />
      </RadarChart>
    </div>
  );
}

export const radarStrings: Recipe = {
  id: "radar-strings",
  title: "Radar strings",
  category: "shaders",
  description:
    "Plucked strands of cool light shimmer across the polygons as the radar opens.",
  look: "a radar comparing this release against the last on six scores. As the polygons open out from the centre, a handful of thin cyan, green and violet strands vibrate across the filled shapes, flashing where they cross an edge, then fade. Hovering a polygon plucks the strings again around the pointer.",
  charts: [
    {
      id: "radar",
      label: "Radar",
      rootComponent: "RadarChart",
      Preview: RadarStringsChart,
      install: ["radar-chart", "shader-reveal"],
      steps: [
        "Keep `<RadarGrid />`, `<RadarAxis />`, `<RadarLabels />` and one `<RadarArea index={i} />` per series; `margin={44}` on `<RadarChart>` leaves room for labels and glow.",
        'Add `<ShaderReveal effect="strings" palette="aurora" fx={{ count: 6, crossFlash: 2 }} />` (from `@/components/charts/shader-reveal`) as the last child of `<RadarChart>` — fewer strands than the default nine keep the polygons readable; `crossFlash` brightens where a strand crosses a stroke.',
        BLEND_STEP,
      ],
      code: `"use client";

import { useTheme } from "next-themes";
import { RadarArea } from "@/components/charts/radar-area";
import { RadarAxis } from "@/components/charts/radar-axis";
import { RadarChart } from "@/components/charts/radar-chart";
import { RadarGrid } from "@/components/charts/radar-grid";
import { RadarLabels } from "@/components/charts/radar-labels";
import { ShaderReveal } from "@/components/charts/shader-reveal";

export function ReleaseRadar({
  data,
  metrics,
}: {
  data: { label: string; values: Record<string, number> }[];
  metrics: { key: string; label: string }[];
}) {
${BLEND_SOURCE}

  return (
    <div className="mx-auto aspect-square w-full max-w-[360px]">
      <RadarChart data={data} margin={44} metrics={metrics}>
        <RadarGrid />
        <RadarAxis />
        <RadarLabels fontSize={10} offset={14} />
        {data.map((item, index) => (
          <RadarArea index={index} key={item.label} />
        ))}
        <ShaderReveal
          blend={blend}
          effect="strings"
          fx={{ count: 6, crossFlash: 2 }}
          palette="aurora"
        />
      </RadarChart>
    </div>
  );
}
`,
    },
  ],
};

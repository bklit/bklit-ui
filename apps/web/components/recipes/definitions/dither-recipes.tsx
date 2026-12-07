"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  BarXAxis,
  ChartCallout,
  ChartTooltip,
  DitherPattern,
  Grid,
  PieCenter,
  PieChart,
  PieSlice,
  Ring,
  RingCenter,
  RingChart,
  useChartStable,
  XAxis,
  YAxis,
} from "@bklitui/ui/charts";
import { useId } from "react";
import type { Recipe } from "@/lib/recipes/types";
import {
  recipeDeploymentData,
  recipeMonthlyData,
  recipePieData,
  recipeRingData,
} from "../recipe-data";
import { BAR_MARGIN, RADIAL_SHELL_CLASS } from "./shared";

/* -------------------------------------------------------------------------- */
/* Dithered deployments                                                       */
/* -------------------------------------------------------------------------- */

const millions = (value: number) =>
  value === 0 ? "" : `${Math.round(value)}M`;
const monthYear = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric",
});

/** Monthly rows read as "Dec '23", not a day of the month. */
const shortMonth = (date: Date) =>
  `${date.toLocaleString("en-US", { month: "short" })} '${String(date.getFullYear()).slice(2)}`;

const DEC_2025 = new Date(2025, 11, 1);
const JAN_2026 = new Date(2026, 0, 1);

/** Dashed vertical rule with a mono label, e.g. a year boundary. */
function DateRule({ date, label }: { date: Date; label: string }) {
  const { xScale, innerHeight } = useChartStable();
  const x = xScale(date) ?? 0;
  return (
    <g fontFamily="var(--font-mono)" fontSize={11} pointerEvents="none">
      <line
        stroke="currentColor"
        strokeDasharray="2 3"
        strokeOpacity={0.5}
        x1={x}
        x2={x}
        y1={0}
        y2={innerHeight}
      />
      <text
        fill="currentColor"
        fillOpacity={0.6}
        textAnchor="end"
        x={x - 6}
        y={-8}
      >
        {label}
      </text>
    </g>
  );
}

function DitheredDeployments() {
  const data = recipeDeploymentData;
  const first = data[0];
  const last = data.at(-1);
  const dec = data.find((row) => row.date.getTime() === DEC_2025.getTime());
  if (!(first && last && dec)) {
    return null;
  }

  return (
    <div className="dark flex flex-col gap-6 rounded-xl border bg-background px-6 pt-6 pb-4 text-foreground">
      <div className="flex flex-col gap-1.5">
        <span className="font-mono text-muted-foreground text-xs uppercase tracking-wider">
          Monthly deployments
        </span>
        <span className="font-semibold text-4xl tabular-nums tracking-tight">
          {millions(last.deployments)}
        </span>
        <span className="font-mono text-muted-foreground text-xs">
          {monthYear.format(first.date)} to {monthYear.format(last.date)} ·{" "}
          {(last.deployments / dec.deployments).toFixed(1)}× since{" "}
          {monthYear.format(dec.date)}
        </span>
      </div>
      <AreaChart
        aspectRatio="2.2 / 1"
        data={data}
        margin={{ top: 28, right: 12, bottom: 28, left: 40 }}
      >
        <Grid horizontal numTicksRows={4} strokeDasharray="1,4" />
        <Area
          dataKey="deployments"
          dither={{ cell: 3, tint: 0.06 }}
          fill="var(--foreground)"
          strokeWidth={2}
        />
        <DateRule date={JAN_2026} label="Jan 2026" />
        <ChartCallout
          dataKey="deployments"
          label={`${monthYear.format(dec.date)} · ${millions(dec.deployments)}`}
          x={dec.date}
        />
        <ChartCallout
          dataKey="deployments"
          direction="left"
          filled
          label={millions(last.deployments)}
          x={last.date}
        />
        <YAxis formatValue={millions} numTicks={5} />
        <XAxis labels={data.map((row) => shortMonth(row.date))} />
        <ChartTooltip
          rows={(point) => [
            {
              color: "var(--foreground)",
              label: "Deployments",
              value: `${Number(point.deployments).toFixed(1)}M`,
            },
          ]}
        />
      </AreaChart>
    </div>
  );
}

export const ditheredDeployments: Recipe = {
  id: "dithered-deployments",
  title: "Dithered deployments",
  category: "color-shape",
  description:
    "A monochrome area whose fill breaks into square pixels toward the baseline, with mono callouts on the milestones.",
  look: "a dark card with a small mono caption, a large headline number (the latest value, e.g. 400M) and a mono sub-line with the date range and growth multiple. Below, an area chart drawn only in the foreground colour: a 2px line over an ordered (Bayer) dither fill that is solid just under the curve and dissolves into scattered 3px square pixels toward the baseline, like a gradient fading out. Dotted horizontal guides, a y-axis in millions, a dashed vertical rule labelled `Jan 2026` in mono, a hollow square marker with a 45° leader and a mono label on Dec 2025, and a filled square on the last point labelled with the headline value.",
  charts: [
    {
      id: "area",
      label: "Area",
      rootComponent: "AreaChart",
      Preview: DitheredDeployments,
      install: ["area-chart", "chart-callout"],
      steps: [
        'Wrap the chart in a dark card: `<div className="dark flex flex-col gap-6 rounded-xl border bg-background px-6 pt-6 pb-4 text-foreground">` (the `dark` class flips every token inside, so `var(--foreground)` is white). Above the chart add a mono uppercase caption, the latest value in `text-4xl font-semibold tabular-nums`, and a mono sub-line with the date range and growth multiple.',
        'On the `<Area>`, set `fill="var(--foreground)"`, `strokeWidth={2}` and `dither={{ cell: 3, tint: 0.06 }}` — the fill becomes ordered-dither pixels, dense under the curve and sparse at the baseline, over a 6% tint.',
        'Use `<Grid horizontal numTicksRows={4} strokeDasharray="1,4" />`, `<YAxis formatValue={millions} numTicks={5} />` where `millions` rounds to whole millions (`400M`) and leaves the baseline unlabelled so it does not collide with the first x label. Pass `<XAxis labels={data.map((row) => shortMonth(row.date))} />` so monthly rows read as month and year, use margins `{ top: 28, right: 12, bottom: 28, left: 40 }`, and draw the date-rule label at `y={-8}`, just above the plot.',
        'Add a `DateRule` child that reads `xScale` / `innerHeight` from `useChartStable()` and draws a dashed (`strokeDasharray="2 3"`, 50% opacity) full-height `<line>` at the year boundary with a right-aligned mono `<text>` label beside it.',
        'Add `<ChartCallout x={milestone.date} dataKey="deployments" label="Dec 2025 · 61M" />` (from `@/components/charts/chart-callout`) for a milestone, and `<ChartCallout x={last.date} dataKey="deployments" direction="left" filled label="400M" />` for the end point.',
        'Give `<ChartTooltip>` a `rows` function returning one row: `color: "var(--foreground)"`, `label: "Deployments"`, and the value to one decimal with an `M` suffix (`61.0M`).',
      ],
      code: `"use client";

import { Area, AreaChart } from "@/components/charts/area-chart";
import { ChartCallout } from "@/components/charts/chart-callout";
import { useChartStable } from "@/components/charts/chart-context";
import { Grid } from "@/components/charts/grid";
import { ChartTooltip } from "@/components/charts/tooltip";
import { XAxis } from "@/components/charts/x-axis";
import { YAxis } from "@/components/charts/y-axis";

const millions = (value: number) =>
  value === 0 ? "" : \`\${Math.round(value)}M\`;
const monthYear = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric",
});

/** Monthly rows read as "Dec '23", not a day of the month. */
const shortMonth = (date: Date) =>
  \`\${date.toLocaleString("en-US", { month: "short" })} '\${String(date.getFullYear()).slice(2)}\`;

const DEC_2025 = new Date(2025, 11, 1);
const JAN_2026 = new Date(2026, 0, 1);

/** Dashed vertical rule with a mono label, e.g. a year boundary. */
function DateRule({ date, label }: { date: Date; label: string }) {
  const { xScale, innerHeight } = useChartStable();
  const x = xScale(date) ?? 0;
  return (
    <g fontFamily="var(--font-mono)" fontSize={11} pointerEvents="none">
      <line
        stroke="currentColor"
        strokeDasharray="2 3"
        strokeOpacity={0.5}
        x1={x}
        x2={x}
        y1={0}
        y2={innerHeight}
      />
      <text
        fill="currentColor"
        fillOpacity={0.6}
        textAnchor="end"
        x={x - 6}
        y={-8}
      >
        {label}
      </text>
    </g>
  );
}

export function DeploymentsChart({
  data,
}: {
  data: { date: Date; deployments: number }[];
}) {
  const first = data[0];
  const last = data.at(-1);
  const dec = data.find((row) => row.date.getTime() === DEC_2025.getTime());
  if (!(first && last && dec)) {
    return null;
  }

  return (
    <div className="dark flex flex-col gap-6 rounded-xl border bg-background px-6 pt-6 pb-4 text-foreground">
      <div className="flex flex-col gap-1.5">
        <span className="font-mono text-muted-foreground text-xs uppercase tracking-wider">
          Monthly deployments
        </span>
        <span className="font-semibold text-4xl tabular-nums tracking-tight">
          {millions(last.deployments)}
        </span>
        <span className="font-mono text-muted-foreground text-xs">
          {monthYear.format(first.date)} to {monthYear.format(last.date)} ·{" "}
          {(last.deployments / dec.deployments).toFixed(1)}× since{" "}
          {monthYear.format(dec.date)}
        </span>
      </div>
      <AreaChart
        aspectRatio="2.2 / 1"
        data={data}
        margin={{ top: 28, right: 12, bottom: 28, left: 40 }}
      >
        <Grid horizontal numTicksRows={4} strokeDasharray="1,4" />
        <Area
          dataKey="deployments"
          dither={{ cell: 3, tint: 0.06 }}
          fill="var(--foreground)"
          strokeWidth={2}
        />
        <DateRule date={JAN_2026} label="Jan 2026" />
        <ChartCallout
          dataKey="deployments"
          label={\`\${monthYear.format(dec.date)} · \${millions(dec.deployments)}\`}
          x={dec.date}
        />
        <ChartCallout
          dataKey="deployments"
          direction="left"
          filled
          label={millions(last.deployments)}
          x={last.date}
        />
        <YAxis formatValue={millions} numTicks={5} />
        <XAxis labels={data.map((row) => shortMonth(row.date))} />
        <ChartTooltip
          rows={(point) => [
            {
              color: "var(--foreground)",
              label: "Deployments",
              value: \`\${Number(point.deployments).toFixed(1)}M\`,
            },
          ]}
        />
      </AreaChart>
    </div>
  );
}
`,
    },
  ],
};

/* -------------------------------------------------------------------------- */
/* Dither bars                                                                */
/* -------------------------------------------------------------------------- */

const thousands = (value: number) => `$${(value / 1000).toFixed(1)}k`;

/** Top margin leaves room for the callout above the tallest bar. */
const DITHER_BAR_MARGIN = { ...BAR_MARGIN, top: 36 };

function DitherBars() {
  const data = recipeMonthlyData;
  const best = data.reduce((top, row) =>
    row.revenue > top.revenue ? row : top
  );
  return (
    <BarChart data={data} margin={DITHER_BAR_MARGIN} xDataKey="month">
      <Grid horizontal strokeDasharray="1,4" />
      <Bar dataKey="revenue" dither={{ cell: 3 }} fill="var(--chart-1)" />
      <ChartCallout
        dataKey="revenue"
        label={`${best.month} · ${thousands(best.revenue)}`}
        x={best.month}
      />
      <BarXAxis />
      <ChartTooltip />
    </BarChart>
  );
}

export const ditherBars: Recipe = {
  id: "dither-bars",
  title: "Dither bars",
  category: "color-shape",
  description:
    "Bars that are solid at the value end and break into pixels toward the baseline, with a callout on the best month.",
  look: "every bar is filled with an ordered (Bayer) dither in the accent colour: solid at the top of the bar, thinning into scattered 3px square pixels toward the baseline over a faint tint of the same colour, like a vertical gradient that fades out. Dotted horizontal guides. The best month has a hollow square marker on its top edge with a 45° leader and a mono label such as `Dec · $7.9k`.",
  charts: [
    {
      id: "bar",
      label: "Bar",
      rootComponent: "BarChart",
      Preview: DitherBars,
      install: ["bar-chart", "chart-callout"],
      steps: [
        'Give the `<Bar>` `fill="var(--chart-1)"` and `dither={{ cell: 3 }}` — solid at the value end, dissolving toward the base over a faint tint (`dither` replaces `pattern`; it also works grouped, stacked and horizontal).',
        'Set `<Grid horizontal strokeDasharray="1,4" />` (add one as the first child if there is none).',
        'Find the best row (`data.reduce((top, row) => (row.revenue > top.revenue ? row : top))`) and add `<ChartCallout x={best.month} dataKey="revenue" label="…" />` (from `@/components/charts/chart-callout`) after the bars, labelled with the month and the value in thousands, e.g. `Dec · $7.9k`.',
        "Raise the top margin to 36 so the callout label clears the tallest bar.",
      ],
      code: `"use client";

import { Bar } from "@/components/charts/bar";
import { BarChart } from "@/components/charts/bar-chart";
import { BarXAxis } from "@/components/charts/bar-x-axis";
import { ChartCallout } from "@/components/charts/chart-callout";
import { Grid } from "@/components/charts/grid";
import { ChartTooltip } from "@/components/charts/tooltip";

const thousands = (value: number) => \`$\${(value / 1000).toFixed(1)}k\`;

export function RevenueChart({
  data,
}: {
  data: { month: string; revenue: number }[];
}) {
  const best = data.reduce((top, row) =>
    row.revenue > top.revenue ? row : top
  );
  return (
    <BarChart
      data={data}
      margin={{ top: 36, right: 8, bottom: 40, left: 8 }}
      xDataKey="month"
    >
      <Grid horizontal strokeDasharray="1,4" />
      <Bar dataKey="revenue" dither={{ cell: 3 }} fill="var(--chart-1)" />
      <ChartCallout
        dataKey="revenue"
        label={\`\${best.month} · \${thousands(best.revenue)}\`}
        x={best.month}
      />
      <BarXAxis />
      <ChartTooltip />
    </BarChart>
  );
}
`,
    },
  ],
};

/* -------------------------------------------------------------------------- */
/* Pixel donut                                                                */
/* -------------------------------------------------------------------------- */

function PixelDonut() {
  const uid = useId().replace(/:/g, "");
  const data = recipePieData;
  return (
    <div className={RADIAL_SHELL_CLASS}>
      <PieChart cornerRadius={2} data={data} innerRadius={60} padAngle={0.03}>
        <DitherPattern
          colors={data.map((item) => item.color)}
          from={0.1}
          id={`${uid}-dither`}
          kind="radial"
        />
        {data.map((item, index) => (
          <PieSlice
            fill={`url(#${uid}-dither-${index})`}
            index={index}
            key={item.label}
            showGlow={false}
          />
        ))}
        <PieCenter defaultLabel="Visits" />
      </PieChart>
    </div>
  );
}

export const pixelDonut: Recipe = {
  id: "pixel-donut",
  title: "Pixel donut",
  category: "pie-ring",
  description:
    "Every slice dithers from a solid rim to scattered pixels at the hole — a radial gradient made of squares.",
  look: "a donut with small gaps and slightly rounded corners where each slice is filled with an ordered (Bayer) dither in its palette colour: solid at the outer rim, breaking into scattered 3px square pixels toward the inner edge, so the ring reads as a radial gradient fading into the hole. No hover glow; the centre shows the total, switching to the hovered slice.",
  charts: [
    {
      id: "donut",
      label: "Donut",
      rootComponent: "PieChart",
      Preview: PixelDonut,
      install: ["pie-chart", "dither"],
      steps: [
        "Give every datum a `color` of `var(--chart-N)` (cycling 1–5) if it doesn't have one.",
        'Inside `<PieChart>`, before the slices, add one `<DitherPattern kind="radial" colors={data.map((d) => d.color)} from={0.1} />` (from `@/components/charts/dither`) whose `id` is `<uid>-dither`, with `uid` from `useId()` minus colons. It reads the radius from the chart and makes one pattern per colour, with ids `<uid>-dither-0`, `<uid>-dither-1`, ….',
        'Set `fill="url(#<uid>-dither-<index>)"` and `showGlow={false}` on each `<PieSlice>`.',
        'Use `innerRadius={60}`, `padAngle={0.03}` and `cornerRadius={2}` on `<PieChart>`, and keep a `<PieCenter defaultLabel="…" />` after the slices.',
      ],
      code: `"use client";

import { useId } from "react";
import { DitherPattern } from "@/components/charts/dither";
import { PieCenter } from "@/components/charts/pie-center";
import { PieChart } from "@/components/charts/pie-chart";
import { PieSlice } from "@/components/charts/pie-slice";

export function TrafficSources({
  data,
}: {
  data: { label: string; value: number; color: string }[];
}) {
  const uid = useId().replace(/:/g, "");
  return (
    <div className="mx-auto aspect-square w-full max-w-[280px]">
      <PieChart cornerRadius={2} data={data} innerRadius={60} padAngle={0.03}>
        <DitherPattern
          colors={data.map((item) => item.color)}
          from={0.1}
          id={\`\${uid}-dither\`}
          kind="radial"
        />
        {data.map((item, index) => (
          <PieSlice
            fill={\`url(#\${uid}-dither-\${index})\`}
            index={index}
            key={item.label}
            showGlow={false}
          />
        ))}
        <PieCenter defaultLabel="Visits" />
      </PieChart>
    </div>
  );
}
`,
    },
  ],
};

/* -------------------------------------------------------------------------- */
/* Comet rings                                                                */
/* -------------------------------------------------------------------------- */

function CometRings() {
  const uid = useId().replace(/:/g, "");
  const data = recipeRingData;
  return (
    <div className={RADIAL_SHELL_CLASS}>
      <RingChart data={data}>
        {data.map((item, index) => (
          <DitherPattern
            color={item.color}
            id={`${uid}-ring-${index}`}
            key={`dither-${item.label}`}
            kind="angular"
            span={(Math.PI * 2 * item.value) / item.maxValue}
          />
        ))}
        {data.map((item, index) => (
          <Ring
            fill={`url(#${uid}-ring-${index})`}
            index={index}
            key={item.label}
            showGlow={false}
          />
        ))}
        <RingCenter defaultLabel="Sessions" />
      </RingChart>
    </div>
  );
}

export const cometRings: Recipe = {
  id: "comet-rings",
  title: "Comet rings",
  category: "pie-ring",
  description:
    "Progress rings with a pixel tail: solid at the head, dithering away back along the arc.",
  look: "concentric progress rings, each in its palette colour, where the progress arc is an ordered (Bayer) dither that runs along the arc: scattered 3px square pixels at the start, getting denser until the arc is solid at its leading end, like a comet with a pixelated tail. Each ring's tail is scaled to its own progress so every head is solid. Grey tracks behind, no hover glow, and the centre shows the total, switching to the hovered ring.",
  charts: [
    {
      id: "rings",
      label: "Rings",
      rootComponent: "RingChart",
      Preview: CometRings,
      install: ["ring-chart", "dither"],
      steps: [
        "Give every datum a `color` (`var(--chart-N)`) and a `maxValue`.",
        'Inside `<RingChart>`, before the rings, add one `<DitherPattern kind="angular" color={item.color} span={(Math.PI * 2 * item.value) / item.maxValue} />` per datum (from `@/components/charts/dither`) with `id` `<uid>-ring-<index>`, `uid` from `useId()` minus colons. `span` stretches the ramp over that ring\'s progress so the head is solid; the start angle and radius come from the chart.',
        'Set `fill="url(#<uid>-ring-<index>)"` and `showGlow={false}` on each `<Ring>`.',
        'Keep `<RingCenter defaultLabel="…" />` after the rings.',
      ],
      code: `"use client";

import { useId } from "react";
import { DitherPattern } from "@/components/charts/dither";
import { Ring } from "@/components/charts/ring";
import { RingCenter } from "@/components/charts/ring-center";
import { RingChart } from "@/components/charts/ring-chart";

export function ChannelGoals({
  data,
}: {
  data: { label: string; value: number; maxValue: number; color: string }[];
}) {
  const uid = useId().replace(/:/g, "");
  return (
    <div className="mx-auto aspect-square w-full max-w-[280px]">
      <RingChart data={data}>
        {data.map((item, index) => (
          <DitherPattern
            color={item.color}
            id={\`\${uid}-ring-\${index}\`}
            key={\`dither-\${item.label}\`}
            kind="angular"
            span={(Math.PI * 2 * item.value) / item.maxValue}
          />
        ))}
        {data.map((item, index) => (
          <Ring
            fill={\`url(#\${uid}-ring-\${index})\`}
            index={index}
            key={item.label}
            showGlow={false}
          />
        ))}
        <RingCenter defaultLabel="Sessions" />
      </RingChart>
    </div>
  );
}
`,
    },
  ],
};

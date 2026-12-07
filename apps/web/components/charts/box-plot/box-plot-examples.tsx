"use client";

import {
  Bar,
  BarChart,
  BarTick,
  BarWhisker,
  BarXAxis,
  BarYAxis,
  boxPlotData,
  ChartTooltip,
  Grid,
  PatternPreset,
  type TooltipRow,
  YAxis,
} from "@bklitui/ui/charts";
import { createChartExamplePreview } from "@/lib/chart-example-preview";

const BoxPlotExampleChart = createChartExamplePreview(BarChart);

/** Park–Miller PRNG: the same samples on every render and server. */
function rng(seed: number) {
  let a = seed * 7919 + 1;
  return () => {
    a = (a * 16_807) % 2_147_483_647;
    return (a - 1) / 2_147_483_646;
  };
}

/** Roughly normal samples (sum of uniforms), rounded to whole ms. */
function samples(seed: number, mean: number, spread: number, n = 60) {
  const next = rng(seed);
  return Array.from({ length: n }, () => {
    const z = next() + next() + next() + next() - 2;
    return Math.round(mean + z * spread);
  });
}

const ENDPOINTS = [
  { endpoint: "/login", mean: 120, spread: 40, color: "var(--chart-1)" },
  { endpoint: "/search", mean: 260, spread: 90, color: "var(--chart-2)" },
  { endpoint: "/feed", mean: 190, spread: 60, color: "var(--chart-3)" },
  { endpoint: "/upload", mean: 420, spread: 120, color: "var(--chart-4)" },
  { endpoint: "/export", mean: 340, spread: 160, color: "var(--chart-5)" },
  { endpoint: "/billing", mean: 160, spread: 45, color: "var(--chart-1)" },
];

/** Response times per endpoint, with two slow outliers each. */
export const latencyRows = ENDPOINTS.map((row, i) => ({
  endpoint: row.endpoint,
  color: row.color,
  values: [
    ...samples(i + 1, row.mean, row.spread),
    Math.round(row.mean + row.spread * 3.2),
    Math.round(row.mean + row.spread * 4),
  ],
}));

export const latencyRowsSnippet = `const rows = [
  { endpoint: "/login", values: [118, 96, 141, 102, /* … */ 248] },
  { endpoint: "/search", values: [231, 305, 198, 274, /* … */ 620] },
  { endpoint: "/feed", values: [176, 214, 162, 201, /* … */ 430] },
  // one row per box, with every sample in \`values\`
];`;

const latencyData = boxPlotData(latencyRows);

const ms = (value: number) => `${Math.round(value)} ms`;

/** Tooltip rows: the five-number summary and the outlier count. */
export function boxPlotTooltipRows(
  point: Record<string, unknown>,
  color = "var(--chart-1)"
): TooltipRow[] {
  const outliers = Array.isArray(point.boxOutliers)
    ? point.boxOutliers.length
    : 0;
  return [
    { color, label: "Max", value: ms(Number(point.boxMax)) },
    { color, label: "Q3", value: ms(Number(point.boxQ3)) },
    { color, label: "Median", value: ms(Number(point.boxMedian)) },
    { color, label: "Q1", value: ms(Number(point.boxQ1)) },
    { color, label: "Min", value: ms(Number(point.boxMin)) },
    ...(outliers > 0 ? [{ color, label: "Outliers", value: outliers }] : []),
  ];
}

function rowColorTooltipRows(point: Record<string, unknown>) {
  return boxPlotTooltipRows(point, String(point.color));
}

function rowDotColor(point: Record<string, unknown>) {
  return String(point.color);
}

const tooltipCode = `  <ChartTooltip
    rows={(p) =>
      [["Max", "boxMax"], ["Q3", "boxQ3"], ["Median", "boxMedian"], ["Q1", "boxQ1"], ["Min", "boxMin"]].map(
        ([label, key]) => ({ color: "var(--chart-line-primary)", label, value: \`\${Math.round(Number(p[key]))} ms\` })
      )
    }
  />`;

const marginLeftAxis = { top: 16, right: 8, bottom: 40, left: 56 };

export const boxPlotLatencyCode = `const data = boxPlotData(rows);

<BarChart data={data} xDataKey="endpoint" margin={{ top: 16, right: 8, bottom: 40, left: 56 }}>
  <PatternPreset id="box-pattern" preset="diagonal-up" color="rgba(0,0,0,0.35)" scale={1.5} />
  <Grid horizontal />
  <BarWhisker lowKey="boxMin" highKey="boxMax" outliersKey="boxOutliers" />
  <Bar baseKey="boxQ1" dataKey="boxQ3" lineCap={4} pattern="url(#box-pattern)" insideStrokeWidth={1} />
  <BarTick valueKey="boxMedian" />
  <YAxis formatValue={(v) => \`\${v} ms\`} />
  <BarXAxis />
${tooltipCode}
</BarChart>`;

export function BoxPlotLatencyChart() {
  return (
    <BoxPlotExampleChart
      data={latencyData}
      margin={marginLeftAxis}
      xDataKey="endpoint"
    >
      <PatternPreset
        color="rgba(0,0,0,0.35)"
        id="box-plot-hero-pattern"
        preset="diagonal-up"
        scale={1.5}
      />
      <Grid horizontal />
      <BarWhisker highKey="boxMax" lowKey="boxMin" outliersKey="boxOutliers" />
      <Bar
        baseKey="boxQ1"
        dataKey="boxQ3"
        insideStrokeWidth={1}
        lineCap={4}
        pattern="url(#box-plot-hero-pattern)"
      />
      <BarTick valueKey="boxMedian" />
      <YAxis formatValue={ms} />
      <BarXAxis />
      <ChartTooltip rows={boxPlotTooltipRows} />
    </BoxPlotExampleChart>
  );
}

export const boxPlotHorizontalCode = `const data = boxPlotData(rows);

<BarChart data={data} orientation="horizontal" xDataKey="endpoint" margin={{ top: 8, right: 16, bottom: 8, left: 72 }}>
  <Grid vertical horizontal={false} />
  <BarWhisker lowKey="boxMin" highKey="boxMax" outliersKey="boxOutliers" capWidth={0} />
  <Bar baseKey="boxQ1" dataKey="boxQ3" fill="var(--chart-3)" lineCap="round" />
  <BarTick valueKey="boxMedian" width={0.6} />
  <BarYAxis />
  <ChartTooltip showCrosshair={false} />
</BarChart>`;

export function BoxPlotHorizontalChart() {
  return (
    <BoxPlotExampleChart
      data={latencyData}
      margin={{ top: 8, right: 16, bottom: 8, left: 72 }}
      orientation="horizontal"
      xDataKey="endpoint"
    >
      <Grid horizontal={false} vertical />
      <BarWhisker
        capWidth={0}
        highKey="boxMax"
        lowKey="boxMin"
        outliersKey="boxOutliers"
      />
      <Bar baseKey="boxQ1" dataKey="boxQ3" fill="var(--chart-3)" />
      <BarTick valueKey="boxMedian" width={0.6} />
      <BarYAxis />
      <ChartTooltip
        rows={(p) => boxPlotTooltipRows(p, "var(--chart-3)")}
        showCrosshair={false}
      />
    </BoxPlotExampleChart>
  );
}

export const boxPlotColorsCode = `const data = boxPlotData(rows); // each row also has a \`color\`

<BarChart data={data} xDataKey="endpoint" margin={{ top: 16, right: 8, bottom: 40, left: 56 }}>
  <Grid horizontal />
  <BarWhisker colorKey="color" lowKey="boxMin" highKey="boxMax" outliersKey="boxOutliers" outlierFill="currentColor" strokeDasharray="3 3" />
  <Bar baseKey="boxQ1" dataKey="boxQ3" colorKey="color" lineCap={4} />
  <BarTick valueKey="boxMedian" />
  <YAxis formatValue={(v) => \`\${v} ms\`} />
  <BarXAxis />
  <ChartTooltip dotColor={(p) => String(p.color)} />
</BarChart>`;

export function BoxPlotColorsChart() {
  return (
    <BoxPlotExampleChart
      data={latencyData}
      margin={marginLeftAxis}
      xDataKey="endpoint"
    >
      <Grid horizontal />
      <BarWhisker
        colorKey="color"
        highKey="boxMax"
        lowKey="boxMin"
        outlierFill="currentColor"
        outliersKey="boxOutliers"
        strokeDasharray="3 3"
      />
      <Bar baseKey="boxQ1" colorKey="color" dataKey="boxQ3" lineCap={4} />
      <BarTick valueKey="boxMedian" />
      <YAxis formatValue={ms} />
      <BarXAxis />
      <ChartTooltip dotColor={rowDotColor} rows={rowColorTooltipRows} />
    </BoxPlotExampleChart>
  );
}

/** Two releases per endpoint, one box each. */
const releaseData = latencyRows.slice(0, 4).map((row, i) => {
  const [before] = boxPlotData([{ values: row.values }]);
  const [after] = boxPlotData([
    { values: samples(i + 20, (ENDPOINTS[i]?.mean ?? 200) * 0.7, 45) },
  ]);
  return {
    endpoint: row.endpoint,
    beforeMin: before?.boxMin,
    beforeQ1: before?.boxQ1,
    beforeMedian: before?.boxMedian,
    beforeQ3: before?.boxQ3,
    beforeMax: before?.boxMax,
    afterMin: after?.boxMin,
    afterQ1: after?.boxQ1,
    afterMedian: after?.boxMedian,
    afterQ3: after?.boxQ3,
    afterMax: after?.boxMax,
  };
});

export const boxPlotGroupedSnippet = `// One boxPlotData call per release, merged into one row per endpoint
const data = [
  { endpoint: "/login", beforeMin: 52, beforeQ1: 98, beforeMedian: 121, beforeQ3: 142, beforeMax: 196,
    afterMin: 38, afterQ1: 70, afterMedian: 84, afterQ3: 99, afterMax: 131 },
  // …
];`;

export const boxPlotGroupedCode = `<BarChart data={data} xDataKey="endpoint" margin={{ top: 16, right: 8, bottom: 40, left: 56 }}>
  <Grid horizontal />
  <BarWhisker barKey="beforeQ3" lowKey="beforeMin" highKey="beforeMax" groupGap={12} />
  <BarWhisker barKey="afterQ3" lowKey="afterMin" highKey="afterMax" groupGap={12} />
  <Bar baseKey="beforeQ1" dataKey="beforeQ3" fill="var(--chart-3)" groupGap={12} lineCap={4} />
  <Bar baseKey="afterQ1" dataKey="afterQ3" fill="var(--chart-1)" groupGap={12} lineCap={4} />
  <BarTick barKey="beforeQ3" valueKey="beforeMedian" groupGap={12} />
  <BarTick barKey="afterQ3" valueKey="afterMedian" groupGap={12} />
  <YAxis formatValue={(v) => \`\${v} ms\`} />
  <BarXAxis />
  <ChartTooltip />
</BarChart>`;

function releaseRows(point: Record<string, unknown>): TooltipRow[] {
  return [
    {
      color: "var(--chart-3)",
      label: "Before (median)",
      value: ms(Number(point.beforeMedian)),
    },
    {
      color: "var(--chart-1)",
      label: "After (median)",
      value: ms(Number(point.afterMedian)),
    },
  ];
}

export function BoxPlotGroupedChart() {
  return (
    <BoxPlotExampleChart
      data={releaseData}
      margin={marginLeftAxis}
      xDataKey="endpoint"
    >
      <Grid horizontal />
      <BarWhisker
        barKey="beforeQ3"
        groupGap={12}
        highKey="beforeMax"
        lowKey="beforeMin"
      />
      <BarWhisker
        barKey="afterQ3"
        groupGap={12}
        highKey="afterMax"
        lowKey="afterMin"
      />
      <Bar
        baseKey="beforeQ1"
        dataKey="beforeQ3"
        fill="var(--chart-3)"
        groupGap={12}
        lineCap={4}
      />
      <Bar
        baseKey="afterQ1"
        dataKey="afterQ3"
        fill="var(--chart-1)"
        groupGap={12}
        lineCap={4}
      />
      <BarTick barKey="beforeQ3" groupGap={12} valueKey="beforeMedian" />
      <BarTick barKey="afterQ3" groupGap={12} valueKey="afterMedian" />
      <YAxis formatValue={ms} />
      <BarXAxis />
      <ChartTooltip rows={releaseRows} />
    </BoxPlotExampleChart>
  );
}

/** Conversion rate per variant with a 95% confidence interval. */
export const conversionRows = [
  { variant: "Control", rate: 4.1, low: 3.6, high: 4.6 },
  { variant: "Short form", rate: 5.2, low: 4.6, high: 5.8 },
  { variant: "Social proof", rate: 4.7, low: 4.0, high: 5.4 },
  { variant: "Price anchor", rate: 6.0, low: 5.1, high: 6.9 },
  { variant: "Urgency", rate: 3.8, low: 3.1, high: 4.5 },
];

export const conversionSnippet = `const chartData = [
  { variant: "Control", rate: 4.1, low: 3.6, high: 4.6 },
  { variant: "Short form", rate: 5.2, low: 4.6, high: 5.8 },
  { variant: "Social proof", rate: 4.7, low: 4.0, high: 5.4 },
  { variant: "Price anchor", rate: 6.0, low: 5.1, high: 6.9 },
  { variant: "Urgency", rate: 3.8, low: 3.1, high: 4.5 },
];`;

const pct = (value: number) => `${value}%`;

function conversionTooltipRows(point: Record<string, unknown>): TooltipRow[] {
  return [
    { color: "var(--chart-2)", label: "Rate", value: `${point.rate}%` },
    {
      color: "var(--chart-2)",
      label: "95% CI",
      value: `${point.low}% – ${point.high}%`,
    },
  ];
}

export const errorBarsCode = `<BarChart data={chartData} xDataKey="variant" margin={{ top: 16, right: 8, bottom: 40, left: 40 }}>
  <Grid horizontal />
  <Bar dataKey="rate" fill="var(--chart-2)" lineCap={4} />
  <BarWhisker lowKey="low" highKey="high" />
  <YAxis formatValue={(v) => \`\${v}%\`} />
  <BarXAxis />
  <ChartTooltip
    rows={(p) => [
      { color: "var(--chart-2)", label: "Rate", value: \`\${p.rate}%\` },
      { color: "var(--chart-2)", label: "95% CI", value: \`\${p.low}% – \${p.high}%\` },
    ]}
  />
</BarChart>`;

export function ErrorBarsChart() {
  return (
    <BoxPlotExampleChart
      data={conversionRows}
      margin={{ top: 16, right: 8, bottom: 40, left: 40 }}
      xDataKey="variant"
    >
      <Grid horizontal />
      <Bar dataKey="rate" fill="var(--chart-2)" lineCap={4} />
      <BarWhisker highKey="high" lowKey="low" />
      <YAxis formatValue={pct} />
      <BarXAxis />
      <ChartTooltip rows={conversionTooltipRows} />
    </BoxPlotExampleChart>
  );
}

const targetRows = [
  { team: "North", closed: 82, target: 90 },
  { team: "South", closed: 104, target: 95 },
  { team: "East", closed: 67, target: 80 },
  { team: "West", closed: 91, target: 85 },
  { team: "Central", closed: 58, target: 70 },
];

export const targetSnippet = `const chartData = [
  { team: "North", closed: 82, target: 90 },
  { team: "South", closed: 104, target: 95 },
  { team: "East", closed: 67, target: 80 },
  { team: "West", closed: 91, target: 85 },
  { team: "Central", closed: 58, target: 70 },
];`;

export const targetCode = `<BarChart data={chartData} xDataKey="team">
  <PatternPreset id="target-pattern" preset="diagonal-up" color="rgba(0,0,0,0.35)" scale={1.5} />
  <Grid horizontal />
  <Bar dataKey="closed" fill="var(--chart-4)" lineCap={4} pattern="url(#target-pattern)" insideStrokeWidth={1} />
  <BarTick valueKey="target" stroke="var(--chart-foreground)" strokeDasharray="4 3" width={1.3} />
  <BarXAxis />
  <ChartTooltip />
</BarChart>`;

export function TargetTickChart() {
  return (
    <BoxPlotExampleChart data={targetRows} xDataKey="team">
      <PatternPreset
        color="rgba(0,0,0,0.35)"
        id="target-tick-pattern"
        preset="diagonal-up"
        scale={1.5}
      />
      <Grid horizontal />
      <Bar
        dataKey="closed"
        fill="var(--chart-4)"
        insideStrokeWidth={1}
        lineCap={4}
        pattern="url(#target-tick-pattern)"
        stroke="var(--chart-4)"
      />
      <BarTick
        stroke="var(--chart-foreground)"
        strokeDasharray="4 3"
        valueKey="target"
        width={1.3}
      />
      <BarXAxis />
      <ChartTooltip />
    </BoxPlotExampleChart>
  );
}

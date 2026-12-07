"use client";

import {
  Bar,
  BarChart,
  BarXAxis,
  BarYAxis,
  ChartTooltip,
  Grid,
  type TooltipRow,
  waterfallData,
  YAxis,
} from "@bklitui/ui/charts";
import { createChartExamplePreview } from "@/lib/chart-example-preview";

const WaterfallExampleChart = createChartExamplePreview(BarChart);

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

function signedUsd(value: number) {
  return `${value > 0 ? "+" : ""}${usd.format(value)}`;
}

export const waterfallPnlRows = [
  { label: "Revenue", value: 420, total: true },
  { label: "Services", value: 130 },
  { label: "COGS", value: -180 },
  { label: "Payroll", value: -140 },
  { label: "Marketing", value: -60 },
  { label: "Gross", total: true },
  { label: "Tax", value: -35 },
  { label: "Net", total: true },
];

export const waterfallPnlRowsSnippet = `const rows = [
  { label: "Revenue", value: 420, total: true }, // opening balance
  { label: "Services", value: 130 },
  { label: "COGS", value: -180 },
  { label: "Payroll", value: -140 },
  { label: "Marketing", value: -60 },
  { label: "Gross", total: true }, // subtotal: no value
  { label: "Tax", value: -35 },
  { label: "Net", total: true },
];`;

const pnlData = waterfallData(waterfallPnlRows);

/** Tooltip rows: the change for steps, the running total for totals. */
export function waterfallTooltipRows(
  point: Record<string, unknown>
): TooltipRow[] {
  const color = String(point.waterfallColor);
  const end = Number(point.waterfallEnd);
  if (point.waterfallKind === "total") {
    return [{ color, label: "Total", value: usd.format(end) }];
  }
  return [
    {
      color,
      label: "Change",
      value: signedUsd(end - Number(point.waterfallStart)),
    },
    { color, label: "Running total", value: usd.format(end) },
  ];
}

function waterfallDotColor(point: Record<string, unknown>) {
  return String(point.waterfallColor);
}

export const waterfallPnlCode = `const data = waterfallData(rows);

<BarChart data={data} xDataKey="label" margin={{ top: 8, right: 8, bottom: 40, left: 56 }}>
  <Grid horizontal />
  <Bar baseKey="waterfallStart" colorKey="waterfallColor" dataKey="waterfallEnd" lineCap={4} />
  <YAxis formatValue={(v) => \`$\${v}\`} />
  <BarXAxis />
  <ChartTooltip
    dotColor={(p) => p.waterfallColor}
    rows={(p) =>
      p.waterfallKind === "total"
        ? [{ color: p.waterfallColor, label: "Total", value: p.waterfallEnd }]
        : [{ color: p.waterfallColor, label: "Change", value: p.waterfallEnd - p.waterfallStart }]
    }
  />
</BarChart>`;

const marginLeftAxis = { top: 8, right: 8, bottom: 40, left: 56 };

function formatAxisUsd(value: number) {
  return usd.format(value);
}

export function WaterfallPnlChart() {
  return (
    <WaterfallExampleChart
      data={pnlData}
      margin={marginLeftAxis}
      xDataKey="label"
    >
      <Grid horizontal />
      <Bar
        baseKey="waterfallStart"
        colorKey="waterfallColor"
        dataKey="waterfallEnd"
        lineCap={4}
      />
      <YAxis formatValue={formatAxisUsd} />
      <BarXAxis />
      <ChartTooltip dotColor={waterfallDotColor} rows={waterfallTooltipRows} />
    </WaterfallExampleChart>
  );
}

const cashflowRows = [
  { month: "Jan", value: 80 },
  { month: "Feb", value: 45 },
  { month: "Mar", value: -60 },
  { month: "Apr", value: 30 },
  { month: "May", value: -95 },
  { month: "Jun", value: -40 },
  { month: "Jul", value: 70 },
  { month: "Aug", value: 55 },
  { month: "Sep", value: -25 },
  { month: "Oct", value: 90 },
  { month: "Nov", value: 35 },
  { month: "Dec", value: -50 },
  { month: "Year", total: true },
];

export const waterfallCashflowSnippet = `const rows = [
  { month: "Jan", value: 80 },
  { month: "Feb", value: 45 },
  { month: "Mar", value: -60 },
  // …
  { month: "Dec", value: -50 },
  { month: "Year", total: true },
];`;

const cashflowColors = {
  increase: "var(--chart-1)",
  decrease: "var(--chart-5)",
  total: "var(--chart-3)",
};

const cashflowData = waterfallData(cashflowRows, { colors: cashflowColors });

export const waterfallCashflowCode = `const data = waterfallData(rows, {
  colors: { increase: "var(--chart-1)", decrease: "var(--chart-5)", total: "var(--chart-3)" },
});

<BarChart barGap={0.1} data={data} xDataKey="month">
  <Grid horizontal highlightRowValues={[0]} />
  <Bar baseKey="waterfallStart" colorKey="waterfallColor" dataKey="waterfallEnd" lineCap="butt" />
  <BarXAxis />
  <ChartTooltip dotColor={(p) => p.waterfallColor} />
</BarChart>`;

export function WaterfallCashflowChart() {
  return (
    <WaterfallExampleChart barGap={0.1} data={cashflowData} xDataKey="month">
      <Grid highlightRowValues={[0]} horizontal />
      <Bar
        baseKey="waterfallStart"
        colorKey="waterfallColor"
        dataKey="waterfallEnd"
        lineCap="butt"
      />
      <BarXAxis />
      <ChartTooltip dotColor={waterfallDotColor} rows={waterfallTooltipRows} />
    </WaterfallExampleChart>
  );
}

const headcountRows = [
  { team: "Start of year", value: 64, total: true },
  { team: "Engineering", value: 18 },
  { team: "Design", value: 4 },
  { team: "Sales", value: 9 },
  { team: "Support", value: -6 },
  { team: "Attrition", value: -11 },
  { team: "End of year", total: true },
];

export const waterfallHeadcountSnippet = `const rows = [
  { team: "Start of year", value: 64, total: true },
  { team: "Engineering", value: 18 },
  { team: "Design", value: 4 },
  { team: "Sales", value: 9 },
  { team: "Support", value: -6 },
  { team: "Attrition", value: -11 },
  { team: "End of year", total: true },
];`;

const headcountData = waterfallData(headcountRows);

export const waterfallHorizontalCode = `const data = waterfallData(rows);

<BarChart data={data} orientation="horizontal" xDataKey="team" margin={{ top: 8, right: 8, bottom: 8, left: 110 }}>
  <Grid vertical horizontal={false} />
  <Bar baseKey="waterfallStart" colorKey="waterfallColor" dataKey="waterfallEnd" lineCap={4} />
  <BarYAxis />
  <ChartTooltip dotColor={(p) => p.waterfallColor} showCrosshair={false} />
</BarChart>`;

const headcountRowsTooltip = (point: Record<string, unknown>): TooltipRow[] => {
  const color = String(point.waterfallColor);
  const end = Number(point.waterfallEnd);
  if (point.waterfallKind === "total") {
    return [{ color, label: "Headcount", value: end }];
  }
  const change = end - Number(point.waterfallStart);
  return [
    { color, label: "Change", value: change > 0 ? `+${change}` : change },
  ];
};

export function WaterfallHorizontalChart() {
  return (
    <WaterfallExampleChart
      data={headcountData}
      margin={{ top: 8, right: 8, bottom: 8, left: 110 }}
      orientation="horizontal"
      xDataKey="team"
    >
      <Grid horizontal={false} vertical />
      <Bar
        baseKey="waterfallStart"
        colorKey="waterfallColor"
        dataKey="waterfallEnd"
        lineCap={4}
      />
      <BarYAxis />
      <ChartTooltip
        dotColor={waterfallDotColor}
        rows={headcountRowsTooltip}
        showCrosshair={false}
      />
    </WaterfallExampleChart>
  );
}

/** Recharts `BarChartRangeExample`: each bar spans a [low, high] range. */
export const temperatureRangeRows = [
  { month: "Jan", low: -4, high: 5 },
  { month: "Feb", low: -3, high: 7 },
  { month: "Mar", low: 1, high: 12 },
  { month: "Apr", low: 5, high: 17 },
  { month: "May", low: 10, high: 22 },
  { month: "Jun", low: 14, high: 26 },
  { month: "Jul", low: 16, high: 29 },
  { month: "Aug", low: 15, high: 28 },
  { month: "Sep", low: 11, high: 23 },
  { month: "Oct", low: 6, high: 16 },
  { month: "Nov", low: 1, high: 9 },
  { month: "Dec", low: -2, high: 6 },
];

export const temperatureRangeSnippet = `const chartData = [
  { month: "Jan", low: -4, high: 5 },
  { month: "Feb", low: -3, high: 7 },
  { month: "Mar", low: 1, high: 12 },
  // …
  { month: "Dec", low: -2, high: 6 },
];`;

export const temperatureRangeCode = `<BarChart data={chartData} xDataKey="month" margin={{ top: 8, right: 8, bottom: 40, left: 40 }}>
  <Grid horizontal highlightRowValues={[0]} />
  <Bar baseKey="low" dataKey="high" fill="var(--chart-2)" />
  <YAxis formatValue={(v) => \`\${v}°\`} />
  <BarXAxis />
  <ChartTooltip rows={(p) => [{ color: "var(--chart-2)", label: "Range", value: \`\${p.low}° – \${p.high}°\` }]} />
</BarChart>`;

function formatDegrees(value: number) {
  return `${value}°`;
}

function temperatureRows(point: Record<string, unknown>): TooltipRow[] {
  return [
    {
      color: "var(--chart-2)",
      label: "Range",
      value: `${point.low}° – ${point.high}°`,
    },
  ];
}

export function TemperatureRangeChart() {
  return (
    <WaterfallExampleChart
      data={temperatureRangeRows}
      margin={{ top: 8, right: 8, bottom: 40, left: 40 }}
      xDataKey="month"
    >
      <Grid highlightRowValues={[0]} horizontal />
      <Bar baseKey="low" dataKey="high" fill="var(--chart-2)" />
      <YAxis formatValue={formatDegrees} />
      <BarXAxis />
      <ChartTooltip rows={temperatureRows} />
    </WaterfallExampleChart>
  );
}

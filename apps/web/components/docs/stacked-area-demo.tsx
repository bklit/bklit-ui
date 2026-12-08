"use client";

import {
  Area,
  AreaChart,
  ChartTooltip,
  Grid,
  Line,
  LineChart,
  XAxis,
  YAxis,
} from "@bklitui/ui/charts";

function day(i: number) {
  return new Date(Date.UTC(2026, 10, 1 + i));
}

/** Traffic by channel — stacks bottom-up in child order. */
export const channelData = Array.from({ length: 24 }, (_, i) => ({
  date: day(i),
  organic: Math.round(300 + 120 * Math.sin(i / 4) + i * 6),
  paid: Math.round(180 + 90 * Math.cos(i / 3)),
  referral: Math.round(90 + 50 * Math.sin(i / 2 + 1)),
}));

/** Daily series with missing days (`null`). */
export const gapData = Array.from({ length: 24 }, (_, i) => {
  const hole = i === 6 || i === 7 || i === 15;
  return {
    date: day(i),
    visitors: hole ? null : Math.round(420 + 160 * Math.sin(i / 3) + i * 8),
    signups: Math.round(180 + 60 * Math.cos(i / 4) + i * 3),
  };
});

const channels = [
  { key: "organic", color: "var(--chart-1)" },
  { key: "paid", color: "var(--chart-2)" },
  { key: "referral", color: "var(--chart-3)" },
] as const;

const percent = (value: number) => `${Math.round(value * 100)}%`;

// Areas must be direct children of `AreaChart` (it reads their props).
function channelAreas() {
  return channels.map((c) => (
    <Area
      dataKey={c.key}
      fill={c.color}
      fillOpacity={0.55}
      gradientToOpacity={0.35}
      key={c.key}
    />
  ));
}

/** `AreaChart stacked`: totals build up from the bottom series. */
export function StackedAreaDemo() {
  return (
    <div className="w-full">
      <AreaChart data={channelData} stacked>
        <Grid horizontal />
        {channelAreas()}
        <YAxis />
        <XAxis />
        <ChartTooltip />
      </AreaChart>
    </div>
  );
}

/** `stackOffset="expand"`: each day's stack fills 0–100%. */
export function PercentAreaDemo() {
  return (
    <div className="w-full">
      <AreaChart data={channelData} stacked stackOffset="expand">
        <Grid horizontal />
        {channelAreas()}
        <YAxis formatValue={percent} />
        <XAxis />
        <ChartTooltip />
      </AreaChart>
    </div>
  );
}

/** `connectNulls={false}` breaks the line at missing days; `strokeDasharray` dashes it. */
export function LineGapsDemo() {
  return (
    <div className="w-full">
      <LineChart data={gapData}>
        <Grid horizontal />
        <Line
          connectNulls={false}
          dataKey="visitors"
          fadeEdges={false}
          stroke="var(--chart-1)"
        />
        <Line
          dataKey="signups"
          fadeEdges={false}
          stroke="var(--chart-2)"
          strokeDasharray="5 5"
        />
        <XAxis />
        <ChartTooltip />
      </LineChart>
    </div>
  );
}

/** `Area connectNulls={false}`: the fill stops at missing days. */
export function AreaGapsDemo() {
  return (
    <div className="w-full">
      <AreaChart data={gapData}>
        <Grid horizontal />
        <Area connectNulls={false} dataKey="visitors" fill="var(--chart-1)" />
        <XAxis />
        <ChartTooltip />
      </AreaChart>
    </div>
  );
}

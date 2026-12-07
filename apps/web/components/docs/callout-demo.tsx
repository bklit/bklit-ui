"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  BarXAxis,
  ChartCallout,
  type ChartCalloutProps,
  ChartTooltip,
  Grid,
  Line,
  LineChart,
  XAxis,
} from "@bklitui/ui/charts";
import { curveMonotoneX } from "d3-shape";

/** Monthly deployments (millions), Jan 2025 – Dec 2026. */
export const calloutDemoData = Array.from({ length: 24 }, (_, i) => {
  const growth = 18 * 1.085 ** i;
  const wobble = 1 + 0.06 * Math.sin(i * 1.7);
  return {
    date: new Date(2025, i, 1),
    deployments: Math.round(growth * wobble * 10) / 10,
  };
});

const MONTH = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric",
});

function calloutLabel(date: Date) {
  const row = calloutDemoData.find((r) => r.date.getTime() === date.getTime());
  return `${MONTH.format(date)} · ${Math.round(row?.deployments ?? 0)}M`;
}

const DEC_2025 = new Date(2025, 11, 1);
const LAST = calloutDemoData.at(-1)?.date ?? DEC_2025;

const MARGIN = { top: 48, right: 24, bottom: 32, left: 24 };

export function CalloutAreaDemo() {
  return (
    <div className="w-full text-foreground">
      <AreaChart data={calloutDemoData} margin={MARGIN}>
        <Grid horizontal />
        <Area
          curve={curveMonotoneX}
          dataKey="deployments"
          fill="var(--chart-1)"
          stroke="var(--chart-1)"
        />
        <ChartCallout
          dataKey="deployments"
          label={calloutLabel(DEC_2025)}
          x={DEC_2025}
        />
        <ChartCallout
          dataKey="deployments"
          direction="left"
          filled
          label={calloutLabel(LAST)}
          x={LAST}
        />
        <XAxis />
        <ChartTooltip />
      </AreaChart>
    </div>
  );
}

const MARKER_VARIANTS: Pick<
  ChartCalloutProps,
  "marker" | "filled" | "direction" | "shelf"
>[] = [
  { marker: "square" },
  { marker: "circle", shelf: 16 },
  { marker: "diamond", filled: true, direction: "up" },
  { marker: "none", direction: "down-right" },
];

export function CalloutMarkersDemo() {
  return (
    <div className="grid w-full gap-4 text-foreground sm:grid-cols-2">
      {MARKER_VARIANTS.map((variant) => (
        <div className="flex flex-col gap-1" key={variant.marker}>
          <span className="font-mono text-muted-foreground text-xs">
            marker="{variant.marker}"
          </span>
          <LineChart
            aspectRatio="16 / 9"
            data={calloutDemoData}
            margin={{ top: 36, right: 16, bottom: 36, left: 16 }}
          >
            <Line
              curve={curveMonotoneX}
              dataKey="deployments"
              stroke="var(--chart-2)"
            />
            <ChartCallout
              dataKey="deployments"
              label={calloutLabel(DEC_2025)}
              x={DEC_2025}
              {...variant}
            />
          </LineChart>
        </div>
      ))}
    </div>
  );
}

const QUARTERS = [
  { quarter: "Q1", revenue: 42 },
  { quarter: "Q2", revenue: 51 },
  { quarter: "Q3", revenue: 78 },
  { quarter: "Q4", revenue: 64 },
];

export function CalloutBarDemo() {
  return (
    <div className="w-full text-foreground">
      <BarChart
        data={QUARTERS}
        margin={{ top: 48, right: 24, bottom: 32, left: 24 }}
        xDataKey="quarter"
      >
        <Grid horizontal />
        <Bar dataKey="revenue" fill="var(--chart-3)" />
        <ChartCallout
          dataKey="revenue"
          direction="up-right"
          label="Record quarter · $78k"
          marker="none"
          x="Q3"
        />
        <BarXAxis />
        <ChartTooltip showCrosshair={false} />
      </BarChart>
    </div>
  );
}

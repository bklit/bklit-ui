"use client";

import {
  Area,
  ChartTooltip,
  ComposedChart,
  Grid,
  Line,
  SeriesBar,
  XAxis,
  YAxis,
} from "@bklitui/ui/charts";
import { curveMonotoneX } from "d3-shape";
import { useMemo, useState } from "react";
import {
  DataUpdateReplayButton,
  DataUpdateSwitcher,
  seededNoise,
} from "@/components/docs/data-update-demo-controls";

type DateRange = "14d" | "30d";
type Store = "online" | "retail";

const RANGES = [
  { value: "14d", label: "Last 14 days" },
  { value: "30d", label: "Last 30 days" },
] as const;

const STORES = [
  { value: "online", label: "Online" },
  { value: "retail", label: "Retail" },
] as const;

const STORE_SCALE: Record<Store, number> = { online: 4000, retail: 900 };
const START = new Date("2025-03-01").getTime();
const DAY_MS = 86_400_000;

const fullData = Array.from({ length: 30 }, (_, index) => {
  const row: Record<string, Date | number> = {
    date: new Date(START + index * DAY_MS),
  };
  for (const store of Object.keys(STORE_SCALE) as Store[]) {
    const base = STORE_SCALE[store];
    const offset = store === "online" ? 0 : 40;
    row[`${store}Revenue`] = Math.round(
      base *
        (1 +
          Math.sin(index * 0.3 + offset) * 0.25 +
          seededNoise(index + offset) * 0.3)
    );
    row[`${store}Orders`] = Math.round(
      (base / 40) * (0.6 + seededNoise(index + offset + 7) * 0.8)
    );
  }
  return row;
});

export function ComposedChartDataUpdateDemo() {
  const [range, setRange] = useState<DateRange>("14d");
  const [store, setStore] = useState<Store>("online");
  const [replayKey, setReplayKey] = useState(0);
  const data = useMemo(
    () => fullData.slice(range === "14d" ? -14 : -30),
    [range]
  );

  return (
    <div className="w-full space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <DataUpdateSwitcher
          label="Date range"
          onChange={setRange}
          options={RANGES}
          value={range}
        />
        <DataUpdateSwitcher
          label="Store"
          onChange={setStore}
          options={STORES}
          value={store}
        />
        <div className="mx-1 h-5 w-px bg-border" />
        <DataUpdateReplayButton onReplay={() => setReplayKey((k) => k + 1)} />
      </div>
      <div className="relative" key={replayKey}>
        <ComposedChart data={data}>
          <Grid horizontal />
          <SeriesBar
            dataKey={`${store}Orders`}
            fill="color-mix(in oklch, var(--chart-3) 32%, transparent)"
            radius={4}
            stroke="var(--chart-3)"
            yAxisId="orders"
          />
          <Area
            curve={curveMonotoneX}
            dataKey={`${store}Revenue`}
            fill="var(--chart-line-primary)"
            fillOpacity={0.2}
            showHighlight={false}
            showLine={false}
          />
          <Line
            curve={curveMonotoneX}
            dataKey={`${store}Revenue`}
            stroke="var(--chart-line-primary)"
          />
          <YAxis />
          <XAxis />
          <ChartTooltip />
        </ComposedChart>
      </div>
    </div>
  );
}

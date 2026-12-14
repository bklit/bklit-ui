"use client";

import {
  Area,
  AreaChart,
  ChartTooltip,
  Grid,
  XAxis,
  YAxis,
} from "@bklitui/ui/charts";
import { useMemo, useState } from "react";
import {
  DataUpdateReplayButton,
  DataUpdateSwitcher,
  seededNoise,
} from "@/components/docs/data-update-demo-controls";

type DateRange = "7d" | "30d" | "90d";
type Scale = "revenue" | "low";

const RANGES = [
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
] as const;

const SCALES = [
  { value: "revenue", label: "Revenue" },
  { value: "low", label: "~10" },
] as const;

const LAYOUTS = [
  { value: "single", label: "Single" },
  { value: "stacked", label: "Stacked" },
] as const;

const SCALE_BASE: Record<Scale, number> = { revenue: 12_000, low: 8 };

const START = new Date("2025-01-01").getTime();
const DAY_MS = 86_400_000;

const fullData = Array.from({ length: 90 }, (_, index) => {
  const wave = Math.sin(index * 0.15);
  const trend = index / 90;
  const row: Record<string, Date | number> = {
    date: new Date(START + index * DAY_MS),
  };
  for (const scale of Object.keys(SCALE_BASE) as Scale[]) {
    const base = SCALE_BASE[scale];
    row[`${scale}Direct`] =
      Math.round(
        (base * (1 + wave * 0.2 + seededNoise(index) * 0.15 + trend * 0.4)) *
          10
      ) / 10;
    row[`${scale}Referral`] =
      Math.round(
        (base *
          0.6 *
          (1 + Math.cos(index * 0.11) * 0.25 + seededNoise(index + 90) * 0.2)) *
          10
      ) / 10;
  }
  return row;
});

export function AreaChartDataUpdateDemo() {
  const [range, setRange] = useState<DateRange>("30d");
  const [scale, setScale] = useState<Scale>("revenue");
  const [layout, setLayout] = useState<"single" | "stacked">("single");
  const [replayKey, setReplayKey] = useState(0);

  const data = useMemo(
    () => fullData.slice(-{ "7d": 7, "30d": 30, "90d": 90 }[range]),
    [range]
  );
  const stacked = layout === "stacked";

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
          label="Dataset"
          onChange={setScale}
          options={SCALES}
          value={scale}
        />
        <DataUpdateSwitcher
          label="Layout"
          onChange={setLayout}
          options={LAYOUTS}
          value={layout}
        />
        <div className="mx-1 h-5 w-px bg-border" />
        <DataUpdateReplayButton onReplay={() => setReplayKey((k) => k + 1)} />
      </div>
      <div className="relative" key={replayKey}>
        <AreaChart data={data} stacked={stacked}>
          <Grid horizontal />
          <Area
            dataKey={`${scale}Direct`}
            fill="var(--chart-line-primary)"
          />
          {stacked ? (
            <Area
              dataKey={`${scale}Referral`}
              fill="var(--chart-line-secondary)"
            />
          ) : null}
          <YAxis />
          <XAxis />
          <ChartTooltip />
        </AreaChart>
      </div>
    </div>
  );
}

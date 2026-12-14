"use client";

import {
  Bar,
  BarChart,
  BarXAxis,
  ChartTooltip,
  Grid,
  YAxis,
} from "@bklitui/ui/charts";
import { useMemo, useState } from "react";
import {
  DataUpdateReplayButton,
  DataUpdateSwitcher,
  seededNoise,
} from "@/components/docs/data-update-demo-controls";

type Period = "6m" | "12m";
type Scale = "revenue" | "low";

const PERIODS = [
  { value: "6m", label: "Last 6 months" },
  { value: "12m", label: "Last 12 months" },
] as const;

const SCALES = [
  { value: "revenue", label: "Revenue" },
  { value: "low", label: "~10" },
] as const;

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const fullData = MONTHS.map((month, index) => ({
  month,
  revenue: Math.round(
    9000 + Math.sin(index * 0.7) * 3000 + seededNoise(index) * 4000
  ),
  low: Math.round(4 + Math.cos(index * 0.6) * 2 + seededNoise(index + 12) * 6),
}));

export function BarChartDataUpdateDemo() {
  const [period, setPeriod] = useState<Period>("6m");
  const [scale, setScale] = useState<Scale>("revenue");
  const [replayKey, setReplayKey] = useState(0);
  const data = useMemo(
    () => fullData.slice(period === "6m" ? -6 : -12),
    [period]
  );

  return (
    <div className="w-full space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <DataUpdateSwitcher
          label="Period"
          onChange={setPeriod}
          options={PERIODS}
          value={period}
        />
        <DataUpdateSwitcher
          label="Dataset"
          onChange={setScale}
          options={SCALES}
          value={scale}
        />
        <div className="mx-1 h-5 w-px bg-border" />
        <DataUpdateReplayButton onReplay={() => setReplayKey((k) => k + 1)} />
      </div>
      <div className="relative" key={replayKey}>
        <BarChart data={data} xDataKey="month">
          <Grid horizontal />
          <Bar dataKey={scale} fill="var(--chart-line-primary)" />
          <YAxis />
          <BarXAxis />
          <ChartTooltip />
        </BarChart>
      </div>
    </div>
  );
}

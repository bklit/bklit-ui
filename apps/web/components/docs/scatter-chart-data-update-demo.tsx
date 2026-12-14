"use client";

import {
  ChartTooltip,
  Grid,
  Scatter,
  ScatterChart,
  XAxis,
  YAxis,
} from "@bklitui/ui/charts";
import { useMemo, useState } from "react";
import {
  DataUpdateReplayButton,
  DataUpdateSwitcher,
  seededNoise,
} from "@/components/docs/data-update-demo-controls";

type Week = "w1" | "w2" | "w3";

const WEEKS = [
  { value: "w1", label: "Week 1" },
  { value: "w2", label: "Week 2" },
  { value: "w3", label: "Week 3" },
] as const;

const WEEK_INDEX: Record<Week, number> = { w1: 0, w2: 1, w3: 2 };
// Each week's latency sits on a different scale, so the y-domain moves too.
const WEEK_SCALE = [120, 420, 60];
const START = new Date("2025-01-06").getTime();
const DAY_MS = 86_400_000;

function weekData(week: Week) {
  const seed = WEEK_INDEX[week];
  const scale = WEEK_SCALE[seed] ?? 120;
  return Array.from({ length: 28 }, (_, index) => ({
    date: new Date(START + Math.floor(index / 4) * DAY_MS),
    p50: Math.round(scale * (0.4 + seededNoise(index + seed * 40) * 0.5)),
    p95: Math.round(scale * (0.9 + seededNoise(index + seed * 40 + 9) * 0.6)),
  }));
}

export function ScatterChartDataUpdateDemo() {
  const [week, setWeek] = useState<Week>("w1");
  const [replayKey, setReplayKey] = useState(0);
  const data = useMemo(() => weekData(week), [week]);

  return (
    <div className="w-full space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <DataUpdateSwitcher
          label="Week"
          onChange={setWeek}
          options={WEEKS}
          value={week}
        />
        <div className="mx-1 h-5 w-px bg-border" />
        <DataUpdateReplayButton onReplay={() => setReplayKey((k) => k + 1)} />
      </div>
      <div className="relative" key={replayKey}>
        <ScatterChart data={data}>
          <Grid horizontal />
          <Scatter dataKey="p50" fill="var(--chart-1)" />
          <Scatter dataKey="p95" fill="var(--chart-2)" />
          <YAxis />
          <XAxis />
          <ChartTooltip />
        </ScatterChart>
      </div>
    </div>
  );
}

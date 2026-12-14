"use client";

import {
  ChartTooltip,
  Grid,
  LineChart,
  PARTICLE_LINE_GOLD,
  ParticleLine,
  XAxis,
  YAxis,
} from "@bklitui/ui/charts";
import { useMemo, useState } from "react";
import { Label } from "@/components/ui/label";
import {
  RadioGroupPrimitive,
  RadioPrimitive,
} from "@/components/ui/radio-group";
import {
  SegmentedControl,
  SegmentedControlItem,
} from "@/components/ui/segmented-control";
import { Switch } from "@/components/ui/switch";

type Dataset = "revenue" | "high" | "low";

// Three very different magnitudes, so switching rescales the y-domain too.
const DATASET_SCALE: Record<Dataset, { base: number; amplitude: number }> = {
  revenue: { base: 15_000, amplitude: 3000 },
  high: { base: 1000, amplitude: 200 },
  low: { base: 10, amplitude: 2 },
};

const DATASETS: { value: Dataset; label: string }[] = [
  { value: "revenue", label: "Revenue" },
  { value: "high", label: "~1,000" },
  { value: "low", label: "~10" },
];

type DateRange = "7d" | "30d" | "90d";

const DATE_RANGES: { value: DateRange; label: string; days: number }[] = [
  { value: "7d", label: "Last 7 days", days: 7 },
  { value: "30d", label: "Last 30 days", days: 30 },
  { value: "90d", label: "Last 90 days", days: 90 },
];

// Deterministic (no Math.random) so server and client agree on the first frame.
const fullData = Array.from({ length: 90 }, (_, index) => {
  const date = new Date(2026, 0, 1 + index);
  const wave = Math.sin(index * 0.15);
  const noise = (Math.sin(index * 12.9898) * 43_758.5453) % 1;
  const trend = index / 90;
  const point: Record<string, Date | number> = { date };
  for (const [key, { base, amplitude }] of Object.entries(DATASET_SCALE)) {
    point[key] = Math.round(
      base +
        wave * amplitude +
        Math.abs(noise) * amplitude * 0.66 +
        trend * amplitude * 1.5
    );
  }
  return point;
});

export function ParticleLineDateRangeDemo() {
  const [range, setRange] = useState<DateRange>("30d");
  const [dataset, setDataset] = useState<Dataset>("revenue");
  const [showYAxis, setShowYAxis] = useState(true);

  // A new `data` array plays the particle transition; the reveal does not replay.
  const data = useMemo(() => {
    const days = DATE_RANGES.find((r) => r.value === range)?.days ?? 30;
    return fullData
      .slice(-days)
      .map((point) => ({ date: point.date, value: point[dataset] }));
  }, [dataset, range]);

  return (
    <div className="w-full space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <SegmentedControl
          aria-label="Date range"
          render={
            <RadioGroupPrimitive
              onValueChange={(value) => setRange(value as DateRange)}
              value={range}
            />
          }
        >
          {DATE_RANGES.map((option) => (
            <SegmentedControlItem
              key={option.value}
              render={<RadioPrimitive.Root value={option.value} />}
            >
              {option.label}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
        <SegmentedControl
          aria-label="Dataset"
          render={
            <RadioGroupPrimitive
              onValueChange={(value) => setDataset(value as Dataset)}
              value={dataset}
            />
          }
        >
          {DATASETS.map((option) => (
            <SegmentedControlItem
              key={option.value}
              render={<RadioPrimitive.Root value={option.value} />}
            >
              {option.label}
            </SegmentedControlItem>
          ))}
        </SegmentedControl>
        <div className="mx-1 h-5 w-px bg-border" />
        <div className="flex items-center gap-2">
          <Switch
            checked={showYAxis}
            id="particle-line-date-range-y-axis"
            onCheckedChange={setShowYAxis}
          />
          <Label htmlFor="particle-line-date-range-y-axis">Y axis</Label>
        </div>
      </div>
      <LineChart data={data}>
        <Grid horizontal />
        <ParticleLine
          colors={PARTICLE_LINE_GOLD}
          dataKey="value"
          stroke="#ffd45e"
        />
        <XAxis />
        {showYAxis ? <YAxis orientation="left" /> : null}
        <ChartTooltip />
      </LineChart>
    </div>
  );
}

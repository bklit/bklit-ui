"use client";

import {
  ChartStatFlow,
  RadialArea,
  RadialAxis,
  RadialBar,
  RadialCenter,
  RadialChart,
  RadialDotBar,
  RadialLegend,
  RadialLine,
  RadialRingBar,
  RadialScrubber,
  type RadialSeries,
} from "@bklitui/ui/charts";
import type { ParticleScene } from "./types";

const HOURS = 24;
const NOW = 17;

const trafficSeries: RadialSeries[] = [
  { dataKey: "organic", label: "Organic" },
  { dataKey: "referral", label: "Referral" },
  { dataKey: "paid", label: "Paid" },
];

/** Two bumps a day, around 10:00 and 20:00. */
function dayShape(hour: number) {
  return (
    0.25 +
    0.75 * Math.exp(-(((hour - 10) / 3.5) ** 2)) +
    0.6 * Math.exp(-(((hour - 20) / 2.6) ** 2))
  );
}

const trafficDay = Array.from({ length: HOURS }, (_, hour) => ({
  time: `${String(hour).padStart(2, "0")}:00`,
  organic: Math.round(420 * dayShape(hour)),
  referral: Math.round(230 * dayShape(hour + 1.5)),
  paid: Math.round(170 * dayShape(hour - 2)),
}));

const visitSeries: RadialSeries[] = [
  { dataKey: "visits", label: "Today", rampFrom: 0.4 },
];

/** Today up to 17:00; the rest of the day only has yesterday's numbers. */
const visitsToday = Array.from({ length: HOURS }, (_, hour) => ({
  time: `${String(hour).padStart(2, "0")}:00`,
  visits:
    hour <= NOW ? Math.round(780 * dayShape(hour) + 60 * (hour % 3)) : null,
  yesterday: Math.round(700 * dayShape(hour - 0.8)),
}));

const pullRequestSeries: RadialSeries[] = [
  { dataKey: "merged", label: "Merged", rampFrom: 0.4 },
  { dataKey: "ready", label: "Ready" },
  { dataKey: "draft", label: "Draft" },
];

/** 15-minute bins. */
const pullRequestDay = Array.from({ length: 96 }, (_, bin) => {
  const hour = bin / 4;
  const past = hour <= NOW;
  const volume = 620 * dayShape(hour) + 70 * Math.sin(bin * 2.4);
  return {
    time: `${String(Math.floor(hour)).padStart(2, "0")}:${String((bin % 4) * 15).padStart(2, "0")}`,
    merged: past ? Math.max(20, Math.round(volume)) : null,
    ready: past ? Math.round(volume * 0.22) : null,
    draft: past ? Math.round(volume * 0.14) : null,
    yesterday: Math.max(20, Math.round(690 * dayShape(hour - 0.6))),
  };
});

const storageSeries: RadialSeries[] = [
  { dataKey: "photos", label: "Photos" },
  { dataKey: "apps", label: "Apps" },
  { dataKey: "documents", label: "Documents" },
];

const storage = [
  { device: "Phone", photos: 46, apps: 21, documents: 4 },
  { device: "Laptop", photos: 21, apps: 16, documents: 23 },
  { device: "Tablet", photos: 30, apps: 34, documents: 12 },
  { device: "Cloud", photos: 41, apps: 8, documents: 20 },
];

function CenterTotal({ label, value }: { label: string; value: number }) {
  return (
    <ChartStatFlow
      label={label}
      labelClassName="mt-1 text-muted-foreground text-xs"
      value={value}
      valueClassName="font-bold text-2xl leading-none tracking-tight"
    />
  );
}

const sum = (values: Record<string, number>) =>
  Object.values(values).reduce((total, value) => total + value, 0);

export const radialScenes: ParticleScene[] = [
  {
    id: "bars",
    label: "Stacked bars",
    render: () => (
      <RadialChart data={trafficDay} series={trafficSeries}>
        <RadialAxis />
        <RadialBar />
        <RadialCenter>
          {({ datum, totals, values }) => (
            <CenterTotal
              label={datum ? String(datum.time) : "visits"}
              value={sum(datum ? values : totals)}
            />
          )}
        </RadialCenter>
        <RadialLegend showValues={false} />
      </RadialChart>
    ),
  },
  {
    id: "rings",
    label: "Ring bars (partial arc)",
    render: () => (
      <RadialChart
        data={storage}
        endAngle={90}
        maxValue={100}
        orientation="angular"
        ringGap={0.18}
        series={storageSeries}
        startAngle={-90}
        xDataKey="device"
      >
        <RadialAxis
          showCircle={false}
          valueTickFormat={(value) => `${value}%`}
          valueTicks={[0, 25, 50, 75, 100]}
        />
        <RadialRingBar cornerRadius={3} segmentGap={3} />
      </RadialChart>
    ),
  },
  {
    id: "area",
    label: "Stacked area",
    render: () => (
      <RadialChart data={trafficDay} series={trafficSeries}>
        <RadialAxis />
        <RadialArea fillOpacity={0.6} />
        <RadialScrubber />
      </RadialChart>
    ),
  },
  {
    id: "dots",
    label: "Dot bars",
    render: () => (
      <RadialChart data={pullRequestDay} series={pullRequestSeries}>
        <RadialAxis />
        <RadialDotBar ghostDataKey="yesterday" />
        <RadialScrubber />
        <RadialCenter>
          {({ datum, totals, values }) => (
            <CenterTotal
              label={datum ? String(datum.time) : "pull requests"}
              value={sum(datum ? values : totals)}
            />
          )}
        </RadialCenter>
      </RadialChart>
    ),
  },
  {
    id: "composed",
    label: "Bars, ghost and line",
    render: () => (
      <RadialChart data={visitsToday} maxValue="stacked" series={visitSeries}>
        <RadialAxis />
        <RadialBar cornerRadius={4} ghostDataKey="yesterday" />
        <RadialLine
          dash
          dataKey="yesterday"
          showNowMarker={false}
          stroke="var(--chart-3)"
        />
        <RadialCenter>
          {({ datum, totals, values }) => (
            <CenterTotal
              label={datum ? String(datum.time) : "visits today"}
              value={sum(datum ? values : totals)}
            />
          )}
        </RadialCenter>
      </RadialChart>
    ),
  },
];

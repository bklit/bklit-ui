"use client";

import {
  FunnelChart,
  ParticleReveal,
  type ParticleRevealKind,
  type ParticleRevealSettings,
  PieCenter,
  PieChart,
  PieSlice,
  PieTicks,
  RadialArea,
  RadialAxis,
  RadialBar,
  RadialChart,
  RadialDotBar,
  type RadialSeries,
  Ring,
  RingCenter,
  RingChart,
} from "@bklitui/ui/charts";
import type { ReactElement } from "react";
import { cn } from "@/lib/utils";

/** Sample charts for the /effects page, the homepage and the docs. */
export type ParticleChartKind =
  | "ring"
  | "donut"
  | "ticks"
  | "bars"
  | "dots"
  | "area"
  | "funnel";

/** Which preset (`PARTICLE_REVEAL_PRESETS`) each sample chart runs on. */
export const PARTICLE_CHART_PRESET: Record<
  ParticleChartKind,
  ParticleRevealKind
> = {
  ring: "ring",
  donut: "pie",
  ticks: "pie",
  bars: "radial",
  dots: "radial",
  area: "radial",
  funnel: "funnel",
};

const channels = [
  { label: "Search", value: 82, maxValue: 100 },
  { label: "Social", value: 64, maxValue: 100 },
  { label: "Email", value: 47, maxValue: 100 },
];

const traffic = [
  { label: "Search", value: 42 },
  { label: "Direct", value: 26 },
  { label: "Social", value: 18 },
  { label: "Referral", value: 14 },
];

const stages = [
  { label: "Visitors", value: 12_400 },
  { label: "Leads", value: 6800 },
  { label: "Trials", value: 3100 },
  { label: "Paid", value: 1200 },
];

const visitSeries: RadialSeries[] = [
  { dataKey: "search", label: "Search" },
  { dataKey: "social", label: "Social" },
  { dataKey: "email", label: "Email" },
];

/** Two busy spells a day, around 10:00 and 20:00. */
function dayShape(hour: number) {
  return (
    0.25 +
    0.75 * Math.exp(-(((hour - 10) / 3.5) ** 2)) +
    0.6 * Math.exp(-(((hour - 20) / 2.6) ** 2))
  );
}

function visitsByTime(bins: number) {
  return Array.from({ length: bins }, (_, bin) => {
    const hour = (bin * 24) / bins;
    const minutes = String((hour % 1) * 60).padStart(2, "0");
    return {
      time: `${String(Math.floor(hour)).padStart(2, "0")}:${minutes}`,
      search: Math.round(420 * dayShape(hour)),
      social: Math.round(230 * dayShape(hour + 1.5)),
      email: Math.round(170 * dayShape(hour - 2)),
    };
  });
}

const hourly = visitsByTime(24);

function renderChart(kind: ParticleChartKind): ReactElement {
  switch (kind) {
    case "ring":
      return (
        <RingChart
          baseInnerRadius={66}
          data={channels}
          ringGap={6}
          strokeWidth={14}
        >
          {channels.map((channel, index) => (
            <Ring index={index} key={channel.label} />
          ))}
          <RingCenter defaultLabel="Sessions" />
        </RingChart>
      );
    case "donut":
      return (
        <PieChart data={traffic} innerRadius={70} padAngle={0.02}>
          {traffic.map((slice, index) => (
            <PieSlice index={index} key={slice.label} />
          ))}
          <PieCenter defaultLabel="Visits" suffix="k" />
        </PieChart>
      );
    case "ticks":
      return (
        <PieChart data={traffic} innerRadius={82}>
          <PieTicks />
          <PieCenter defaultLabel="Traffic" valueDisplay="percent" />
        </PieChart>
      );
    case "bars":
      return (
        <RadialChart data={hourly} series={visitSeries}>
          <RadialAxis />
          <RadialBar />
        </RadialChart>
      );
    case "dots":
      return (
        <RadialChart data={hourly} series={visitSeries}>
          <RadialAxis />
          <RadialDotBar rows={10} />
        </RadialChart>
      );
    case "area":
      return (
        <RadialChart data={hourly} series={visitSeries}>
          <RadialAxis />
          <RadialArea fillOpacity={0.6} />
        </RadialChart>
      );
    default:
      return <FunnelChart data={stages} />;
  }
}

/** A sample chart that forms out of particles. Remount it (`key`) to replay. */
export function ParticleRevealChart({
  kind,
  className,
  settings,
}: {
  kind: ParticleChartKind;
  className?: string;
  settings?: Partial<ParticleRevealSettings>;
}) {
  return (
    <ParticleReveal
      className={cn(kind !== "funnel" && "max-w-64 lg:max-w-80", className)}
      {...settings}
    >
      {renderChart(kind)}
    </ParticleReveal>
  );
}

/** Docs sidebar card, played each time the card opens. */
export function ParticleRevealSidebarPreview() {
  return <ParticleRevealChart className="mx-auto max-w-40" kind="ticks" />;
}

"use client";

import {
  AreaSparkline,
  FunnelChart,
  Gauge,
  PieCenter,
  PieChart,
  PieSlice,
  RadarArea,
  RadarAxis,
  RadarChart,
  RadarGrid,
  RadarLabels,
  RadialAxis,
  RadialBar,
  RadialCenter,
  RadialChart,
  RadialScrubber,
  Ring,
  RingCenter,
  RingChart,
} from "@bklitui/ui/charts";
import {
  CHECKOUT,
  DEVICES,
  GOALS,
  HOURS,
  METRICS,
  PLANS,
  WEEKLY_INSTALLS,
} from "./cases";
import { type CaseProps, type LabCase, Versions } from "./lab-case";

const SIZE = 260;
const CENTERED = "mx-auto";

function PieCase(props: CaseProps) {
  return (
    <Versions
      {...props}
      Chart={PieChart}
      chart={{
        className: CENTERED,
        data: DEVICES,
        innerRadius: 64,
        size: SIZE,
      }}
      text={{
        label: "Visits by device",
        rowLabel: "Device",
        valueLabel: "Visits",
      }}
    >
      {DEVICES.map(({ label }, index) => (
        <PieSlice index={index} key={label} />
      ))}
      <PieCenter defaultLabel="Visits" />
    </Versions>
  );
}

function RingCase(props: CaseProps) {
  return (
    <Versions
      {...props}
      Chart={RingChart}
      chart={{ className: CENTERED, data: GOALS, size: SIZE }}
      text={{ label: "Progress to goals", rowLabel: "Goal", valueLabel: "Now" }}
    >
      {GOALS.map(({ label }, index) => (
        <Ring index={index} key={label} />
      ))}
      <RingCenter defaultLabel="Total" />
    </Versions>
  );
}

const FUNNEL_STYLE = { aspectRatio: "2 / 1" };

function FunnelCase(props: CaseProps) {
  return (
    <Versions
      {...props}
      Chart={FunnelChart}
      chart={{ color: "var(--chart-1)", data: CHECKOUT, style: FUNNEL_STYLE }}
      text={{ label: "From visit to purchase", valueLabel: "People" }}
    />
  );
}

function RadarCase(props: CaseProps) {
  return (
    <Versions
      {...props}
      Chart={RadarChart}
      chart={{
        className: CENTERED,
        data: PLANS,
        metrics: METRICS,
        size: SIZE + 40,
      }}
      text={{ label: "Plan scores out of 100", rowLabel: "Plan" }}
    >
      <RadarGrid />
      <RadarAxis />
      <RadarLabels />
      {PLANS.map(({ label }, index) => (
        <RadarArea index={index} key={label} />
      ))}
    </Versions>
  );
}

const HOUR_SERIES = [
  { color: "var(--chart-1)", dataKey: "visits", label: "Visits" },
];

function RadialCase(props: CaseProps) {
  return (
    <Versions
      {...props}
      Chart={RadialChart}
      chart={{
        className: CENTERED,
        data: HOURS,
        maxWidth: SIZE + 60,
        series: HOUR_SERIES,
        xDataKey: "time",
      }}
      text={{ label: "Visits by hour of day", rowLabel: "Hour" }}
    >
      <RadialAxis />
      <RadialBar cornerRadius={3} />
      <RadialScrubber />
      <RadialCenter />
    </Versions>
  );
}

const ZONES = [
  { color: "var(--chart-1)", from: 0, label: "Healthy", to: 60 },
  { color: "var(--chart-3)", from: 60, label: "Getting full", to: 85 },
  { color: "var(--color-red-500)", from: 85, label: "Critical", to: 100 },
];

function GaugeCase(props: CaseProps) {
  return (
    <Versions
      {...props}
      Chart={Gauge}
      chart={{
        centerValue: 73,
        className: "mx-auto max-w-72",
        defaultLabel: "Storage",
        suffix: "%",
        value: 73,
        zones: ZONES,
      }}
      text={{
        label: "Storage in use",
        valueLabel: "Storage used",
      }}
    />
  );
}

function SparklineCase({ isOff }: CaseProps) {
  return (
    <AreaSparkline
      accessibility={
        !isOff && {
          explorer: true,
          label: "Installs per week",
          rowKey: "week",
          table: "toggle",
        }
      }
      color="var(--chart-1)"
      data={WEEKLY_INSTALLS}
      dataKey="installs"
      height={72}
    />
  );
}

export const PART_CASES: LabCase[] = [
  {
    id: "pie",
    title: "Pie",
    note: "Values and shares",
    Chart: PieCase,
  },
  {
    id: "ring",
    title: "Ring",
    note: "Each value, its goal and the progress",
    Chart: RingCase,
  },
  {
    id: "funnel",
    title: "Funnel",
    note: "Names the biggest drop",
    Chart: FunnelCase,
  },
  {
    id: "radar",
    title: "Radar",
    note: "One row per shape, one column per axis",
    Chart: RadarCase,
  },
  {
    id: "radial",
    title: "Radial",
    note: "24 hours around a clock",
    Chart: RadialCase,
  },
  {
    id: "gauge",
    title: "Gauge",
    note: "One value, so there is nothing to step through. Zones get names",
    Chart: GaugeCase,
  },
  {
    id: "sparkline",
    title: "Sparkline",
    note: "No axis on screen, so each point is named",
    Chart: SparklineCase,
  },
];

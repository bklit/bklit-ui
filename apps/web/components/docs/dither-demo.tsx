"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  BarXAxis,
  BarYAxis,
  ChartTooltip,
  DitherPattern,
  Grid,
  PieCenter,
  PieChart,
  type PieData,
  PieSlice,
  Ring,
  RingCenter,
  RingChart,
  type RingData,
  XAxis,
} from "@bklitui/ui/charts";
import { curveMonotoneX } from "d3-shape";

/** Monthly deployments (millions), Jan 2024 – Dec 2026. */
const deploymentData = Array.from({ length: 36 }, (_, i) => {
  const growth = 6 * 1.11 ** i;
  const wobble = 1 + 0.07 * Math.sin(i * 1.3);
  return {
    date: new Date(2024, i, 1),
    deployments: Math.round(growth * wobble * 10) / 10,
  };
});

const trafficData = Array.from({ length: 24 }, (_, i) => ({
  date: new Date(2025, i, 1),
  organic: Math.round(40 + 18 * Math.sin(i / 3) + i * 2),
  paid: Math.round(24 + 10 * Math.cos(i / 4) + i),
  referral: Math.round(14 + 6 * Math.sin(i / 2 + 1)),
}));

const buildData = [
  { month: "Jan", builds: 412, previews: 268 },
  { month: "Feb", builds: 468, previews: 301 },
  { month: "Mar", builds: 520, previews: 342 },
  { month: "Apr", builds: 498, previews: 377 },
  { month: "May", builds: 586, previews: 410 },
  { month: "Jun", builds: 642, previews: 455 },
];

const regionData = [
  { region: "us-east", requests: 920 },
  { region: "eu-west", requests: 740 },
  { region: "ap-south", requests: 510 },
  { region: "sa-east", requests: 330 },
  { region: "af-south", requests: 180 },
];

const PIE_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
];

const shareData: PieData[] = [
  { label: "Edge", value: 4250, color: "var(--chart-1)" },
  { label: "Serverless", value: 3120, color: "var(--chart-2)" },
  { label: "Static", value: 2100, color: "var(--chart-3)" },
  { label: "Cron", value: 1050, color: "var(--chart-4)" },
];

const TAU = Math.PI * 2;

const ringData: RingData[] = [
  { label: "Builds", value: 4250, maxValue: 5000, color: "var(--chart-1)" },
  { label: "Previews", value: 3120, maxValue: 5000, color: "var(--chart-2)" },
  { label: "Rollbacks", value: 2100, maxValue: 5000, color: "var(--chart-3)" },
  { label: "Crons", value: 1050, maxValue: 5000, color: "var(--chart-4)" },
];

const AREA_MARGIN = { top: 24, right: 24, bottom: 32, left: 24 };

export function DitherHeroDemo() {
  return (
    <div className="w-full text-foreground">
      <AreaChart data={deploymentData} margin={AREA_MARGIN}>
        <Grid horizontal />
        <Area
          curve={curveMonotoneX}
          dataKey="deployments"
          dither
          fill="var(--chart-1)"
          stroke="var(--chart-1)"
        />
        <XAxis />
        <ChartTooltip />
      </AreaChart>
    </div>
  );
}

export function DitherStackedAreaDemo() {
  return (
    <div className="w-full text-foreground">
      <AreaChart data={trafficData} margin={AREA_MARGIN} stacked>
        <Grid horizontal />
        <Area
          dataKey="organic"
          dither={{ cell: 2, relative: 1 }}
          fill="var(--chart-1)"
        />
        <Area
          dataKey="paid"
          dither={{ cell: 2, relative: 1 }}
          fill="var(--chart-2)"
        />
        <Area
          dataKey="referral"
          dither={{ cell: 2, relative: 1 }}
          fill="var(--chart-3)"
        />
        <XAxis />
        <ChartTooltip />
      </AreaChart>
    </div>
  );
}

export function DitherBarDemo() {
  return (
    <div className="w-full text-foreground">
      <BarChart data={buildData} stacked xDataKey="month">
        <Grid horizontal />
        <Bar
          dataKey="builds"
          dither={{ cell: 2 }}
          fill="var(--chart-1)"
          lineCap="butt"
        />
        <Bar
          dataKey="previews"
          dither={{ cell: 2 }}
          fill="var(--chart-2)"
          lineCap="butt"
        />
        <BarXAxis />
        <ChartTooltip showCrosshair={false} />
      </BarChart>
    </div>
  );
}

export function DitherHorizontalBarDemo() {
  return (
    <div className="w-full text-foreground">
      <BarChart
        aspectRatio="2 / 1"
        data={regionData}
        margin={{ left: 80 }}
        orientation="horizontal"
        xDataKey="region"
      >
        <Grid horizontal={false} vertical />
        <Bar
          dataKey="requests"
          dither={{ cell: 3, gap: 1 }}
          fill="var(--chart-3)"
          lineCap={4}
        />
        <BarYAxis />
        <BarXAxis />
        <ChartTooltip showCrosshair={false} />
      </BarChart>
    </div>
  );
}

const pieFills = shareData.map((d, i) => ({
  ...d,
  fill: `url(#docs-pie-dither-${i})`,
}));

export function DitherPieDemo() {
  return (
    <div className="flex w-full justify-center text-foreground">
      <PieChart data={pieFills} size={280}>
        <DitherPattern colors={PIE_COLORS} id="docs-pie-dither" kind="radial" />
        {pieFills.map((d, i) => (
          <PieSlice index={i} key={d.label} />
        ))}
      </PieChart>
    </div>
  );
}

const donutFills = shareData.map((d, i) => ({
  ...d,
  fill: `url(#docs-donut-dither-${i})`,
}));

export function DitherDonutDemo() {
  return (
    <div className="flex w-full justify-center text-foreground">
      <PieChart data={donutFills} innerRadius={80} padAngle={0.02} size={280}>
        <DitherPattern
          cell={2}
          colors={PIE_COLORS}
          from={1}
          id="docs-donut-dither"
          kind="radial"
          to={0.15}
        />
        {donutFills.map((d, i) => (
          <PieSlice index={i} key={d.label} />
        ))}
        <PieCenter defaultLabel="Functions" />
      </PieChart>
    </div>
  );
}

const ringFills = ringData.map((r, i) => ({
  ...r,
  fill: `url(#docs-ring-dither-${i})`,
}));

export function DitherRingsDemo() {
  return (
    <div className="flex w-full justify-center text-foreground">
      <RingChart data={ringFills} size={300}>
        {ringData.map((r, i) => (
          <DitherPattern
            cell={2}
            color={r.color}
            id={`docs-ring-dither-${i}`}
            key={r.label}
            kind="angular"
            span={(TAU * r.value) / r.maxValue}
          />
        ))}
        {ringFills.map((r, i) => (
          <Ring index={i} key={r.label} />
        ))}
        <RingCenter defaultLabel="Deploys" />
      </RingChart>
    </div>
  );
}

const TONES = [1, 0.7, 0.45, 0.25];

const toneFills = shareData.map((d, i) => ({
  ...d,
  color: "var(--chart-1)",
  fill: `url(#docs-tone-${i})`,
}));

export function DitherFlatTonesDemo() {
  return (
    <div className="flex w-full justify-center text-foreground">
      <PieChart data={toneFills} padAngle={0.03} size={280}>
        {TONES.map((tone, i) => (
          <DitherPattern
            color="var(--chart-1)"
            from={tone}
            id={`docs-tone-${i}`}
            key={tone}
            kind="flat"
          />
        ))}
        {toneFills.map((d, i) => (
          <PieSlice index={i} key={d.label} />
        ))}
      </PieChart>
    </div>
  );
}

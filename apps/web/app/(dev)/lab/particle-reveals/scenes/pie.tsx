"use client";

import {
  LinearGradient,
  PatternLines,
  PieCenter,
  PieChart,
  PieSlice,
  PieTicks,
} from "@bklitui/ui/charts";
import type { ParticleScene } from "./types";

const CHANNELS = [
  { label: "Organic", value: 42 },
  { label: "Paid", value: 26 },
  { label: "Referral", value: 18 },
  { label: "Direct", value: 14 },
];

const COUNTRIES = [
  { label: "United States", value: 31 },
  { label: "Germany", value: 17 },
  { label: "France", value: 13 },
  { label: "Japan", value: 11 },
  { label: "Brazil", value: 9 },
  { label: "Canada", value: 7 },
  { label: "Spain", value: 5 },
  { label: "Norway", value: 4 },
  { label: "Chile", value: 2 },
  { label: "Iceland", value: 1 },
];

const PLANS = [
  {
    label: "Team",
    value: 48,
    color: "var(--chart-1)",
    fill: "url(#particle-pie-gradient)",
  },
  {
    label: "Pro",
    value: 32,
    color: "var(--chart-2)",
    fill: "url(#particle-pie-lines)",
  },
  { label: "Free", value: 20, color: "var(--chart-3)" },
];

export const pieScenes: ParticleScene[] = [
  {
    id: "donut",
    label: "Donut",
    render: () => (
      <PieChart data={CHANNELS} innerRadius={110} padAngle={0.02}>
        {CHANNELS.map((slice, i) => (
          <PieSlice index={i} key={slice.label} />
        ))}
        <PieCenter defaultLabel="Visits" suffix="k" />
      </PieChart>
    ),
  },
  {
    id: "pie",
    label: "Full pie",
    render: () => (
      <PieChart data={CHANNELS}>
        {CHANNELS.map((slice, i) => (
          <PieSlice hoverEffect="grow" index={i} key={slice.label} />
        ))}
      </PieChart>
    ),
  },
  {
    id: "rounded",
    label: "Many slices",
    render: () => (
      <PieChart
        cornerRadius={8}
        data={COUNTRIES}
        innerRadius={90}
        padAngle={0.03}
      >
        {COUNTRIES.map((slice, i) => (
          <PieSlice index={i} key={slice.label} />
        ))}
      </PieChart>
    ),
  },
  {
    id: "half",
    label: "Half circle, gradient and pattern",
    render: () => (
      <PieChart
        cornerRadius={4}
        data={PLANS}
        endAngle={Math.PI / 2}
        innerRadius={120}
        padAngle={0.02}
        startAngle={-Math.PI / 2}
      >
        <LinearGradient
          from="var(--chart-1)"
          id="particle-pie-gradient"
          to="var(--chart-4)"
        />
        <PatternLines
          background="color-mix(in oklab, var(--chart-2) 35%, transparent)"
          height={8}
          id="particle-pie-lines"
          orientation={["diagonal"]}
          stroke="var(--chart-2)"
          strokeWidth={3}
          width={8}
        />
        {PLANS.map((slice, i) => (
          <PieSlice index={i} key={slice.label} />
        ))}
      </PieChart>
    ),
  },
  {
    id: "ticks",
    label: "Ticks",
    render: () => (
      <PieChart data={CHANNELS} innerRadius={150}>
        <PieTicks />
        <PieCenter defaultLabel="Share" valueDisplay="percent" />
      </PieChart>
    ),
  },
  {
    id: "small",
    label: "Small",
    width: "max-w-40",
    render: () => (
      <PieChart data={CHANNELS} innerRadius={38} padAngle={0.04}>
        {CHANNELS.map((slice, i) => (
          <PieSlice index={i} key={slice.label} />
        ))}
      </PieChart>
    ),
  },
];

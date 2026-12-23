"use client";

import { FunnelChart } from "@bklitui/ui/charts";
import type { ParticleScene } from "./types";

const DATA = [
  { label: "Visitors", value: 12_400 },
  { label: "Leads", value: 6800 },
  { label: "Trials", value: 3100 },
  { label: "Paid", value: 1200 },
];

const GRADIENT_DATA = [
  { label: "Visitors", value: 9600, from: "#8b5cf6", to: "#6366f1" },
  { label: "Signups", value: 6900, from: "#6366f1", to: "#3b82f6" },
  { label: "Activated", value: 4700, from: "#3b82f6", to: "#06b6d4" },
  { label: "Subscribed", value: 2900, from: "#06b6d4", to: "#10b981" },
].map(({ from, to, ...stage }) => ({
  ...stage,
  gradient: [
    { offset: "0%", color: from },
    { offset: "100%", color: to },
  ],
}));

const STRAIGHT_DATA = [
  { label: "Impressions", value: 8200 },
  { label: "Clicks", value: 6100 },
  { label: "Carts", value: 3600 },
  { label: "Checkouts", value: 2300 },
  { label: "Orders", value: 1500 },
];

export const funnelScenes: ParticleScene[] = [
  {
    id: "horizontal",
    label: "Horizontal",
    width: "max-w-3xl",
    render: () => <FunnelChart data={DATA} />,
  },
  {
    id: "vertical",
    label: "Vertical",
    width: "max-w-sm",
    render: () => (
      <FunnelChart color="var(--chart-2)" data={DATA} orientation="vertical" />
    ),
  },
  {
    id: "gradient",
    label: "Gradient stages",
    width: "max-w-3xl",
    render: () => <FunnelChart data={GRADIENT_DATA} />,
  },
  {
    id: "straight",
    label: "Straight, grid",
    width: "max-w-3xl",
    render: () => (
      <FunnelChart
        color="var(--chart-3)"
        data={STRAIGHT_DATA}
        edges="straight"
        grid
        layers={5}
      />
    ),
  },
];

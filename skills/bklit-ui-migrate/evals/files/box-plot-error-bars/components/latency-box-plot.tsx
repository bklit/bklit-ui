"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

// Response times (ms) per endpoint, already summarised.
const stats = [
  { endpoint: "/login", min: 42, q1: 68, median: 85, q3: 110, max: 162 },
  { endpoint: "/search", min: 95, q1: 140, median: 180, q3: 236, max: 340 },
  { endpoint: "/cart", min: 30, q1: 52, median: 61, q3: 79, max: 120 },
  { endpoint: "/checkout", min: 120, q1: 188, median: 214, q3: 262, max: 395 },
];

// Recharts has no box plot: stack the gaps between the five numbers.
const data = stats.map((s) => ({
  endpoint: s.endpoint,
  min: s.min,
  bottomWhisker: s.q1 - s.min,
  bottomBox: s.median - s.q1,
  topBox: s.q3 - s.median,
  topWhisker: s.max - s.q3,
}));

interface ShapeProps {
  height: number;
  width: number;
  x: number;
  y: number;
}

function WhiskerShape({ x, y, width, height }: ShapeProps) {
  const cx = x + width / 2;
  return <line stroke="#334155" x1={cx} x2={cx} y1={y} y2={y + height} />;
}

export function LatencyBoxPlot() {
  return (
    <ResponsiveContainer height={300} width="100%">
      <BarChart data={data}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="endpoint" />
        <YAxis tickFormatter={(v) => `${v} ms`} />
        <Tooltip />
        <Bar dataKey="min" fill="none" stackId="box" />
        <Bar dataKey="bottomWhisker" shape={WhiskerShape} stackId="box" />
        <Bar dataKey="bottomBox" fill="#6366f1" stackId="box" />
        <Bar dataKey="topBox" fill="#6366f1" stackId="box" />
        <Bar dataKey="topWhisker" shape={WhiskerShape} stackId="box" />
      </BarChart>
    </ResponsiveContainer>
  );
}

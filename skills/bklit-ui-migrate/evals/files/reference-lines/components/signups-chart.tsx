"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const data = [
  { date: "2024-01-01", signups: 120 },
  { date: "2024-01-02", signups: 132 },
  { date: "2024-01-03", signups: 128 },
  { date: "2024-01-04", signups: 190 },
  { date: "2024-01-05", signups: 210 },
  { date: "2024-01-06", signups: 176 },
  { date: "2024-01-07", signups: 164 },
  { date: "2024-01-08", signups: 158 },
  { date: "2024-01-09", signups: 240 },
  { date: "2024-01-10", signups: 228 },
];

export function SignupsChart() {
  return (
    <ResponsiveContainer height={280} width="100%">
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="date" />
        <YAxis />
        <Tooltip />
        <ReferenceLine label="v2.0 launch" stroke="#6366f1" x="2024-01-04" />
        <ReferenceLine label="Pricing change" stroke="#6366f1" x="2024-01-09" />
        <ReferenceLine stroke="#94a3b8" strokeDasharray="4 4" y={150} />
        <Line dataKey="signups" dot={false} stroke="#2563eb" type="monotone" />
      </LineChart>
    </ResponsiveContainer>
  );
}

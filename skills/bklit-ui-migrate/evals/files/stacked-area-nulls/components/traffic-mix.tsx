"use client";

import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

// Days without tracking are null.
const data = [
  { date: "2024-03-01", organic: 420, paid: 180, referral: 90 },
  { date: "2024-03-02", organic: 460, paid: 210, referral: 110 },
  { date: "2024-03-03", organic: null, paid: null, referral: null },
  { date: "2024-03-04", organic: 510, paid: 240, referral: 95 },
  { date: "2024-03-05", organic: 530, paid: 220, referral: 130 },
  { date: "2024-03-06", organic: 495, paid: 260, referral: 120 },
];

const percent = (v: number) => `${Math.round(v * 100)}%`;

export function TrafficMix() {
  return (
    <div className="grid gap-6">
      <ResponsiveContainer height={260} width="100%">
        <AreaChart data={data} stackOffset="expand">
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="date" />
          <YAxis tickFormatter={percent} />
          <Tooltip />
          <Area
            dataKey="organic"
            fill="#6366f1"
            stackId="1"
            stroke="#6366f1"
            type="monotone"
          />
          <Area
            dataKey="paid"
            fill="#22c55e"
            stackId="1"
            stroke="#22c55e"
            type="monotone"
          />
          <Area
            dataKey="referral"
            fill="#f59e0b"
            stackId="1"
            stroke="#f59e0b"
            type="monotone"
          />
        </AreaChart>
      </ResponsiveContainer>
      <ResponsiveContainer height={200} width="100%">
        <LineChart data={data}>
          <XAxis dataKey="date" />
          <YAxis />
          <Tooltip />
          <Line dataKey="organic" stroke="#6366f1" type="monotone" />
          <Line
            dataKey="paid"
            stroke="#22c55e"
            strokeDasharray="5 5"
            type="monotone"
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

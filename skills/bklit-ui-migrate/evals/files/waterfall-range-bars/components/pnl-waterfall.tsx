"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const steps = [
  { name: "Revenue", value: 420, total: true },
  { name: "Services", value: 130 },
  { name: "COGS", value: -180 },
  { name: "Payroll", value: -140 },
  { name: "Gross", total: true },
  { name: "Tax", value: -35 },
  { name: "Net", total: true },
];

// Running totals -> low / high for each bar.
let running = 0;
const data = steps.map((s) => {
  if (s.total) {
    running = s.value ?? running;
    return { name: s.name, low: 0, high: running, fill: "#64748b" };
  }
  const start = running;
  running += s.value ?? 0;
  return {
    name: s.name,
    low: Math.min(start, running),
    high: Math.max(start, running),
    fill: (s.value ?? 0) < 0 ? "#ef4444" : "#22c55e",
  };
});

export function PnlWaterfall() {
  return (
    <ResponsiveContainer height={320} width="100%">
      <BarChart data={data}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="name" />
        <YAxis tickFormatter={(v) => `$${v}`} />
        <Tooltip />
        <Bar dataKey={(d) => [d.low, d.high]}>
          {data.map((d) => (
            <Cell fill={d.fill} key={d.name} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

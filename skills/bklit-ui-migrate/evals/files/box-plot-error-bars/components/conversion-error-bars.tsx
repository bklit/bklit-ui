"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ErrorBar,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

// Conversion rate (%) per variant with a 95% confidence margin.
const data = [
  { variant: "Control", rate: 3.1, margin: 0.4 },
  { variant: "Short form", rate: 3.8, margin: 0.5 },
  { variant: "One click", rate: 4.6, margin: 0.6 },
];

export function ConversionErrorBars() {
  return (
    <ResponsiveContainer height={280} width="100%">
      <BarChart data={data}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="variant" />
        <YAxis tickFormatter={(v) => `${v}%`} />
        <Tooltip />
        <Bar dataKey="rate" fill="#0ea5e9">
          <ErrorBar dataKey="margin" stroke="#334155" width={8} />
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

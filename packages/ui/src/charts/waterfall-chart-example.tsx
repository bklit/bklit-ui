"use client";

import { Bar } from "./bar";
import { BarChart } from "./bar-chart";
import { BarXAxis } from "./bar-x-axis";
import { Grid } from "./grid";
import { ChartTooltip } from "./tooltip/chart-tooltip";
import { waterfallData } from "./waterfall";
import { YAxis } from "./y-axis";

/**
 * Starter waterfall chart installed by `npx shadcn add @bklit/waterfall-chart`.
 * A waterfall is a `BarChart` with range bars: `waterfallData` works out where
 * each bar starts and ends. Swap `rows` for your own data.
 */
const rows = [
  { label: "Revenue", value: 420, total: true }, // opening balance
  { label: "Services", value: 130 },
  { label: "COGS", value: -180 },
  { label: "Payroll", value: -140 },
  { label: "Marketing", value: -60 },
  { label: "Gross", total: true }, // subtotal: no value
  { label: "Tax", value: -35 },
  { label: "Net", total: true },
];

const data = waterfallData(rows);

export function WaterfallChartExample() {
  return (
    <BarChart
      data={data}
      margin={{ top: 8, right: 8, bottom: 40, left: 56 }}
      xDataKey="label"
    >
      <Grid horizontal />
      <Bar
        baseKey="waterfallStart"
        colorKey="waterfallColor"
        dataKey="waterfallEnd"
        lineCap={4}
      />
      <YAxis formatValue={(v) => `$${v}`} />
      <BarXAxis />
      <ChartTooltip
        dotColor={(p) => String(p.waterfallColor)}
        rows={(p) => {
          const color = String(p.waterfallColor);
          const end = Number(p.waterfallEnd);
          return p.waterfallKind === "total"
            ? [{ color, label: "Total", value: end }]
            : [
                {
                  color,
                  label: "Change",
                  value: end - Number(p.waterfallStart),
                },
              ];
        }}
      />
    </BarChart>
  );
}

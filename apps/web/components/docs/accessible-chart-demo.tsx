"use client";

import {
  Bar,
  BarChart,
  BarXAxis,
  ChartTooltip,
  Grid,
} from "@bklitui/ui/charts";

const DATA = [
  { month: "Jan", revenue: 18_600, costs: 12_400 },
  { month: "Feb", revenue: 21_500, costs: 13_900 },
  { month: "Mar", revenue: 24_100, costs: 15_200 },
  { month: "Apr", revenue: 22_800, costs: 14_700 },
  { month: "May", revenue: 27_900, costs: 16_300 },
  { month: "Jun", revenue: 31_200, costs: 18_100 },
];

const formatDollars = (value: number) => `$${value.toLocaleString("en-US")}`;

export function AccessibleChartDemo() {
  return (
    <div className="w-full">
      <BarChart
        accessibility={{
          formatValue: formatDollars,
          label: "Revenue and costs by month",
          table: "toggle",
        }}
        aspectRatio="16 / 9"
        data={DATA}
        margin={{ bottom: 40, left: 8, right: 8, top: 16 }}
        xDataKey="month"
      >
        <Grid horizontal />
        <Bar dataKey="revenue" fill="var(--chart-1)" />
        <Bar dataKey="costs" fill="var(--chart-3)" />
        <BarXAxis />
        <ChartTooltip />
      </BarChart>
    </div>
  );
}

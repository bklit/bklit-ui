"use client";

import { Bar } from "./bar";
import { BarChart } from "./bar-chart";
import { BarTick, BarWhisker } from "./bar-whisker";
import { BarXAxis } from "./bar-x-axis";
import { boxPlotData } from "./box-plot";
import { Grid } from "./grid";
import { ChartTooltip } from "./tooltip/chart-tooltip";
import { YAxis } from "./y-axis";

/**
 * Starter box plot installed by `npx shadcn add @bklit/box-plot-chart`.
 * A box plot is a `BarChart` with three layers: `BarWhisker` for the range and
 * outliers, a range `Bar` for the box, and `BarTick` for the median.
 * `boxPlotData` works out the numbers from raw samples. Swap `rows` for your
 * own data.
 */
const rows = [
  { endpoint: "/login", values: [118, 96, 141, 102, 248, 110, 125, 99] },
  { endpoint: "/search", values: [231, 305, 198, 274, 620, 255, 240, 288] },
  { endpoint: "/checkout", values: [402, 377, 455, 389, 420, 910, 398, 431] },
  { endpoint: "/profile", values: [84, 92, 77, 101, 88, 95, 180, 90] },
];

const data = boxPlotData(rows);

const summary = [
  ["Max", "boxMax"],
  ["Q3", "boxQ3"],
  ["Median", "boxMedian"],
  ["Q1", "boxQ1"],
  ["Min", "boxMin"],
] as const;

export function BoxPlotChartExample() {
  return (
    <BarChart
      data={data}
      margin={{ top: 16, right: 8, bottom: 40, left: 56 }}
      xDataKey="endpoint"
    >
      <Grid horizontal />
      <BarWhisker highKey="boxMax" lowKey="boxMin" outliersKey="boxOutliers" />
      <Bar baseKey="boxQ1" dataKey="boxQ3" lineCap={4} />
      <BarTick valueKey="boxMedian" />
      <YAxis formatValue={(v) => `${v} ms`} />
      <BarXAxis />
      <ChartTooltip
        rows={(p) =>
          summary.map(([label, key]) => ({
            color: "var(--chart-line-primary)",
            label,
            value: `${Math.round(Number(p[key]))} ms`,
          }))
        }
      />
    </BarChart>
  );
}

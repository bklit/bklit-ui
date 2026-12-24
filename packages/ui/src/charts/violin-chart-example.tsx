"use client";

import { BarChart } from "./bar-chart";
import { BarXAxis } from "./bar-x-axis";
import { Grid } from "./grid";
import { Violin } from "./violin";
import { violinData } from "./violin-data";
import { ViolinBox } from "./violin-layers";
import { ViolinTooltip } from "./violin-tooltip";
import { YAxis } from "./y-axis";

/**
 * Starter violin chart installed by `npx shadcn add @bklit/violin-chart`.
 * A violin chart is a `BarChart` with a `Violin` layer: `violinData` works out
 * the shape and the box plot numbers from raw samples. Swap `rows` for your
 * own data.
 */
const rows = [
  {
    name: "Login",
    values: [82, 91, 96, 101, 104, 108, 110, 115, 119, 124, 131, 142, 158, 187],
  },
  {
    name: "Search",
    values: [
      148, 163, 171, 180, 188, 196, 204, 215, 228, 246, 271, 309, 352, 418,
    ],
  },
  {
    name: "Checkout",
    values: [
      172, 190, 198, 207, 213, 224, 301, 338, 352, 361, 370, 384, 402, 431,
    ],
  },
  {
    name: "Profile",
    values: [71, 76, 80, 84, 86, 89, 91, 94, 97, 101, 106, 112, 121, 139],
  },
];

// Response times can't go below zero, so neither do the shapes.
const data = violinData(rows, { bounds: [0, Number.POSITIVE_INFINITY] });

const formatMs = (value: number) => `${Math.round(value)} ms`;

export function ViolinChartExample() {
  return (
    <BarChart
      barGap={0.3}
      data={data}
      margin={{ top: 16, right: 12, bottom: 40, left: 80 }}
      xDataKey="name"
    >
      <Grid horizontal />
      <Violin />
      <ViolinBox />
      <YAxis formatValue={formatMs} />
      <BarXAxis />
      <ViolinTooltip formatValue={formatMs} label="Response time by page" />
    </BarChart>
  );
}

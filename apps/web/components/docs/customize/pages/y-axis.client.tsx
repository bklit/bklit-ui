"use client";

import {
  ChartTooltip,
  Grid,
  Line,
  LineChart,
  XAxis,
  YAxis,
} from "@bklitui/ui/charts";
import { useCustomize } from "@/components/docs/customize/customize-context";
import { CustomizePanel } from "@/components/docs/customize/customize-panel";
import { jsx, prop, snippet } from "@/components/docs/customize/snippet";
import type { CustomizeControl } from "@/components/docs/customize/types";

const DAY = 24 * 60 * 60 * 1000;
const chartData = [1200, 1450, 1380, 1620, 1850, 1750, 2100].map(
  (value, i) => ({ date: new Date(Date.now() - (6 - i) * DAY), value })
);

const DEFAULTS = {
  orientation: "left",
  numTicks: 5,
  format: "large",
  margin: 50,
};

type Values = typeof DEFAULTS;

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});
const formatUsd = (value: number) => usd.format(value);

/** Studio's y-axis controls are custom types, so these are hand-written. */
const CONTROLS: CustomizeControl[] = [
  {
    type: "segmented",
    key: "orientation",
    label: "Side",
    options: [
      { value: "left", label: "Left" },
      { value: "right", label: "Right" },
    ],
  },
  {
    type: "slider",
    key: "numTicks",
    label: "Approx. tick count",
    min: 1,
    max: 10,
    step: 1,
  },
  {
    type: "segmented",
    key: "format",
    label: "Format",
    options: [
      { value: "large", label: "1.2k" },
      { value: "full", label: "1,200" },
      { value: "usd", label: "$1,200" },
    ],
  },
  {
    type: "slider",
    key: "margin",
    label: "Axis margin",
    min: 30,
    max: 90,
    step: 2,
    suffix: "px",
  },
];

export function YAxisCustomizePreview() {
  const { values, replay } = useCustomize(DEFAULTS);
  const side = values.orientation as "left" | "right";
  return (
    <div className="w-full">
      <LineChart
        data={chartData}
        key={replay}
        margin={{ [side]: values.margin }}
      >
        <Grid fadeHorizontal={false} horizontal vertical />
        <Line dataKey="value" stroke="var(--chart-line-primary)" />
        <YAxis
          formatLargeNumbers={values.format === "large"}
          formatValue={values.format === "usd" ? formatUsd : undefined}
          numTicks={values.numTicks}
          orientation={side}
        />
        <XAxis />
        <ChartTooltip />
      </LineChart>
    </div>
  );
}

function yAxisSnippet(values: Values) {
  const yAxis = jsx("YAxis", [
    prop("orientation", values.orientation, "left"),
    prop("numTicks", values.numTicks, 5),
    values.format === "full" ? "formatLargeNumbers={false}" : null,
    values.format === "usd"
      ? "formatValue={(v) => `$${v.toLocaleString()}`}"
      : null,
  ]);
  return snippet(
    ["LineChart", "Grid", "Line", "YAxis", "XAxis", "ChartTooltip"],
    jsx(
      "LineChart",
      ["data={data}", `margin={{ ${values.orientation}: ${values.margin} }}`],
      [
        "<Grid fadeHorizontal={false} horizontal vertical />",
        '<Line dataKey="value" stroke="var(--chart-line-primary)" />',
        yAxis,
        "<XAxis />",
        "<ChartTooltip />",
      ]
    )
  );
}

export function YAxisCustomize() {
  return (
    <CustomizePanel
      code={yAxisSnippet}
      controls={CONTROLS}
      defaults={DEFAULTS}
    />
  );
}

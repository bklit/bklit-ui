"use client";

import {
  ChartTooltip,
  Grid,
  Line,
  LineChart,
  XAxis,
  type XAxisHoverEffect,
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
  xAxisNumTicks: 5,
  xAxisTickMode: "data",
  showDatePill: true,
  xAxisHoverEffect: "auto",
  tickerHalfWidth: 50,
  xAxisHighlightRadius: 80,
  activeLabelColor: "var(--chart-indicator-color)",
};

type Values = typeof DEFAULTS;

function xAxisProps(values: Values) {
  return {
    numTicks: values.xAxisNumTicks,
    tickMode: values.xAxisTickMode as "data" | "domain",
    hoverEffect: values.xAxisHoverEffect as XAxisHoverEffect,
    tickerHalfWidth: values.tickerHalfWidth,
    highlightRadius: values.xAxisHighlightRadius,
    activeLabelColor: values.activeLabelColor,
  };
}

export function XAxisCustomizePreview() {
  const { values, replay } = useCustomize(DEFAULTS);
  return (
    <div className="w-full">
      <LineChart data={chartData} key={replay}>
        <Grid horizontal />
        <Line dataKey="value" stroke="var(--chart-line-primary)" />
        <XAxis {...xAxisProps(values)} />
        <ChartTooltip showDatePill={values.showDatePill} />
      </LineChart>
    </div>
  );
}

function xAxisSnippet(values: Values) {
  const p = xAxisProps(values);
  const highlight =
    p.hoverEffect === "highlight" ||
    (p.hoverEffect === "auto" && !values.showDatePill);
  const fade =
    values.showDatePill &&
    (p.hoverEffect === "fade" || p.hoverEffect === "auto");
  const xAxis = jsx("XAxis", [
    prop("numTicks", p.numTicks, 5),
    prop("tickMode", p.tickMode, "data"),
    prop("hoverEffect", p.hoverEffect, "auto"),
    fade ? prop("tickerHalfWidth", p.tickerHalfWidth, 50) : null,
    highlight ? prop("highlightRadius", p.highlightRadius, 80) : null,
    highlight
      ? prop("activeLabelColor", p.activeLabelColor, DEFAULTS.activeLabelColor)
      : null,
  ]);
  return snippet(
    ["LineChart", "Grid", "Line", "XAxis", "ChartTooltip"],
    jsx(
      "LineChart",
      ["data={data}"],
      [
        "<Grid horizontal />",
        '<Line dataKey="value" stroke="var(--chart-line-primary)" />',
        xAxis,
        jsx("ChartTooltip", [prop("showDatePill", values.showDatePill, true)]),
      ]
    )
  );
}

export function XAxisCustomizeControls({
  controls,
}: {
  controls: CustomizeControl[];
}) {
  return (
    <CustomizePanel
      code={xAxisSnippet}
      controls={controls}
      defaults={DEFAULTS}
    />
  );
}

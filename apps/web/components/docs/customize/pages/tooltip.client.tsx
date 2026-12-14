"use client";

import {
  ChartCrosshair,
  ChartTooltip,
  Grid,
  Line,
  LineChart,
  XAxis,
} from "@bklitui/ui/charts";
import { useCustomize } from "@/components/docs/customize/customize-context";
import { CustomizePanel } from "@/components/docs/customize/customize-panel";
import { jsx, prop, snippet } from "@/components/docs/customize/snippet";
import type { CustomizeControl } from "@/components/docs/customize/types";

const DAY = 24 * 60 * 60 * 1000;
const chartData = [
  [1200, 4500],
  [1450, 5100],
  [1380, 4900],
  [1620, 5800],
  [1850, 6800],
  [1750, 6400],
  [2100, 7800],
  [2320, 8700],
].map(([users, pageviews], i) => ({
  date: new Date(Date.now() - (29 - i * 4) * DAY),
  users,
  pageviews,
}));

const DEFAULTS = {
  showCrosshair: true,
  crosshairColor: "var(--chart-crosshair)",
  crosshairStyle: "solid",
  crosshairFadeEdges: "both",
  showTooltipDots: true,
  tooltipDotVariant: "dot",
  showTooltipDatePill: true,
  tooltipDatePillVariant: "solid",
  tooltipDatePillAnimation: "roll",
  tooltipDatePillVelocity: false,
  showYAxisPill: false,
  tooltipMatchCrosshair: false,
  tooltipDamping: 20,
};

type Values = typeof DEFAULTS;

const CROSSHAIR_DASH = "4,4";

function tooltipProps(values: Values) {
  const dashed = values.crosshairStyle === "dashed";
  return {
    showCrosshair: values.showCrosshair,
    indicatorColor: values.crosshairColor,
    indicatorDasharray: dashed ? CROSSHAIR_DASH : undefined,
    indicatorFadeEdges: dashed
      ? undefined
      : (values.crosshairFadeEdges as "both" | "none" | "top" | "bottom"),
    showDots: values.showTooltipDots,
    dotVariant: values.tooltipDotVariant as "dot" | "ring",
    showDatePill: values.showTooltipDatePill,
    datePillVariant: values.tooltipDatePillVariant as "solid" | "glass",
    datePillAnimation: values.tooltipDatePillAnimation as "roll" | "static",
    datePillVelocity: values.tooltipDatePillVelocity,
    matchCrosshair: values.tooltipMatchCrosshair,
    damping: values.tooltipMatchCrosshair ? undefined : values.tooltipDamping,
  };
}

export function TooltipCustomizePreview() {
  const { values, replay } = useCustomize(DEFAULTS);
  return (
    <div className="w-full">
      <LineChart data={chartData} key={replay}>
        <Grid horizontal />
        <Line dataKey="users" stroke="var(--chart-line-primary)" />
        <Line dataKey="pageviews" stroke="var(--chart-line-secondary)" />
        <XAxis />
        <ChartTooltip {...tooltipProps(values)} />
        {values.showYAxisPill ? <ChartCrosshair vertical={false} /> : null}
      </LineChart>
    </div>
  );
}

function tooltipSnippet(values: Values) {
  const p = tooltipProps(values);
  const tooltip = jsx("ChartTooltip", [
    prop("showCrosshair", p.showCrosshair, true),
    prop("indicatorColor", p.indicatorColor, "var(--chart-crosshair)"),
    prop("indicatorDasharray", p.indicatorDasharray),
    prop("indicatorFadeEdges", p.indicatorFadeEdges, "both"),
    prop("showDots", p.showDots, true),
    prop("dotVariant", p.dotVariant, "dot"),
    prop("showDatePill", p.showDatePill, true),
    prop("datePillVariant", p.datePillVariant, "solid"),
    prop("datePillAnimation", p.datePillAnimation, "roll"),
    prop("datePillVelocity", p.datePillVelocity, false),
    prop("matchCrosshair", p.matchCrosshair, false),
    prop("damping", p.damping, 20),
  ]);
  return snippet(
    [
      "LineChart",
      "Grid",
      "Line",
      "XAxis",
      "ChartTooltip",
      values.showYAxisPill && "ChartCrosshair",
    ],
    jsx(
      "LineChart",
      ["data={data}"],
      [
        "<Grid horizontal />",
        '<Line dataKey="users" stroke="var(--chart-line-primary)" />',
        '<Line dataKey="pageviews" stroke="var(--chart-line-secondary)" />',
        "<XAxis />",
        tooltip,
        values.showYAxisPill && "<ChartCrosshair vertical={false} />",
      ]
    )
  );
}

export function TooltipCustomizeControls({
  controls,
}: {
  controls: CustomizeControl[];
}) {
  return (
    <CustomizePanel
      code={tooltipSnippet}
      controls={controls}
      defaults={DEFAULTS}
    />
  );
}

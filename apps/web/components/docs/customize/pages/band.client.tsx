"use client";

import {
  Band,
  type BandFadeEdges,
  type BandFillType,
  ChartTooltip,
  Grid,
  Line,
  LineChart,
  type PatternPresetId,
  XAxis,
} from "@bklitui/ui/charts";
import { useCustomize } from "@/components/docs/customize/customize-context";
import { CustomizePanel } from "@/components/docs/customize/customize-panel";
import { jsx, prop, snippet } from "@/components/docs/customize/snippet";
import type { CustomizeControl } from "@/components/docs/customize/types";

function bandDemoValue(index: number): number {
  const trend = 4.2 * index;
  const swell = Math.sin(index / 3.6) * 22;
  const ripple = Math.cos(index / 1.45) * 11;
  const jitter = Math.sin(index / 0.62) * 6;
  return Math.round(140 + trend + swell + ripple + jitter);
}

/** Same series as `BandRangeDemo`: a line plus a per-row min / max. */
const rangeData = Array.from({ length: 24 }, (_, i) => {
  const value = bandDemoValue(i);
  return {
    date: new Date(2024, 0, i + 1),
    value,
    valueUpper: Math.round(
      value + value * 0.12 * (0.75 + 0.25 * Math.sin(i / 1.9))
    ),
    valueLower: Math.round(
      value - value * 0.12 * (0.75 + 0.25 * Math.cos(i / 2.6))
    ),
  };
});

const DEFAULTS = {
  bandFillType: "solid",
  bandFill: "var(--chart-line-primary)",
  bandFillOpacity: 0.15,
  bandGradientToOpacity: 0,
  bandPattern: "diagonal-up",
  bandStrokeStyle: "solid",
  bandStrokeWidth: 1,
  bandStrokeOpacity: 0.4,
  bandShowUpperStroke: true,
  bandShowLowerStroke: true,
  bandFade: "none",
  bandShowInTooltip: true,
};

type Values = typeof DEFAULTS;

const DASH: Record<string, string | undefined> = {
  solid: undefined,
  dashed: "4,4",
  dotted: "1,3",
};

const FADE: Record<string, BandFadeEdges | undefined> = {
  none: undefined,
  left: "left",
  right: "right",
  all: true,
};

function bandProps(values: Values) {
  const fillType = values.bandFillType as BandFillType;
  return {
    fill: values.bandFill,
    fillType,
    fillOpacity: values.bandFillOpacity,
    gradientToOpacity:
      fillType === "gradient" ? values.bandGradientToOpacity : undefined,
    pattern:
      fillType === "pattern"
        ? (values.bandPattern as PatternPresetId)
        : undefined,
    strokeWidth: values.bandStrokeWidth,
    strokeDasharray: DASH[values.bandStrokeStyle],
    strokeOpacity: values.bandStrokeOpacity,
    upperStroke: values.bandShowUpperStroke ? undefined : (false as const),
    lowerStroke: values.bandShowLowerStroke ? undefined : (false as const),
    fadeEdges: FADE[values.bandFade],
    showInTooltip: values.bandShowInTooltip,
  };
}

export function BandCustomizePreview() {
  const { values, replay } = useCustomize(DEFAULTS);
  return (
    <div className="w-full">
      <LineChart data={rangeData} key={replay}>
        <Grid horizontal />
        <Band
          {...bandProps(values)}
          label="range"
          lowerKey="valueLower"
          upperKey="valueUpper"
        />
        <Line dataKey="value" stroke="var(--chart-line-primary)" />
        <XAxis />
        <ChartTooltip />
      </LineChart>
    </div>
  );
}

function bandSnippet(values: Values) {
  const p = bandProps(values);
  const band = jsx("Band", [
    'upperKey="valueUpper"',
    'lowerKey="valueLower"',
    'label="range"',
    prop("fill", p.fill, "var(--chart-line-primary)"),
    prop("fillType", p.fillType, "solid"),
    prop("fillOpacity", p.fillOpacity, 0.15),
    prop("gradientToOpacity", p.gradientToOpacity, 0),
    prop("pattern", p.pattern, "diagonal-up"),
    prop("strokeWidth", p.strokeWidth, 1),
    prop("strokeDasharray", p.strokeDasharray),
    prop("strokeOpacity", p.strokeOpacity, 1),
    p.upperStroke === false ? "upperStroke={false}" : null,
    p.lowerStroke === false ? "lowerStroke={false}" : null,
    prop("fadeEdges", p.fadeEdges as boolean | string | undefined),
    prop("showInTooltip", p.showInTooltip, true),
  ]);
  return snippet(
    ["LineChart", "Grid", "Band", "Line", "XAxis", "ChartTooltip"],
    jsx(
      "LineChart",
      ["data={data}"],
      [
        "<Grid horizontal />",
        band,
        '<Line dataKey="value" stroke="var(--chart-line-primary)" />',
        "<XAxis />",
        "<ChartTooltip />",
      ]
    )
  );
}

export function BandCustomizeControls({
  controls,
}: {
  controls: CustomizeControl[];
}) {
  return (
    <CustomizePanel
      code={bandSnippet}
      controls={controls}
      defaults={DEFAULTS}
    />
  );
}

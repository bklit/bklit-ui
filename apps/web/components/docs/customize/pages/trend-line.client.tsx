"use client";

import {
  ChartTooltip,
  Grid,
  Line,
  LineChart,
  TrendLine,
  type TrendLineStrokeStyle,
  XAxis,
} from "@bklitui/ui/charts";
import { fadeEdgesValue } from "@/components/docs/customize/curves";
import { useCustomize } from "@/components/docs/customize/customize-context";
import { CustomizePanel } from "@/components/docs/customize/customize-panel";
import { jsx, prop, snippet } from "@/components/docs/customize/snippet";
import type {
  CustomizeControl,
  CustomizeValue,
} from "@/components/docs/customize/types";
import { buildLineChartDemoData } from "@/components/docs/line-chart-demo-data";

const lineData = buildLineChartDemoData();

const DEFAULTS = {
  trendLineStrokeStyle: "dashed",
  trendLineColor: "var(--chart-1)",
  trendLineGradientStart: "var(--chart-3)",
  trendLineGradientEnd: "var(--chart-1)",
  trendLineDash: "6,4",
  trendLineStrokeWidth: 2,
  trendLineOpacity: 1,
  trendLineFadeEdges: "none",
  trendLineFadeEdgesLength: 15,
};

type Values = typeof DEFAULTS;

/** The gradient stroke reads best with faded ends, as in the original demo. */
function coupledFade(style: CustomizeValue) {
  return style === "gradient" ? "both" : "none";
}

function trendProps(values: Values) {
  const strokeStyle = values.trendLineStrokeStyle as TrendLineStrokeStyle;
  const fade = fadeEdgesValue(values.trendLineFadeEdges);
  return {
    strokeStyle,
    stroke: values.trendLineColor,
    gradientStart:
      strokeStyle === "gradient" ? values.trendLineGradientStart : undefined,
    gradientEnd:
      strokeStyle === "gradient" ? values.trendLineGradientEnd : undefined,
    strokeDasharray:
      strokeStyle === "dashed" ? values.trendLineDash : undefined,
    strokeWidth: values.trendLineStrokeWidth,
    opacity: values.trendLineOpacity,
    fadeEdges: fade,
    fadeEdgesLength: fade ? values.trendLineFadeEdgesLength : undefined,
  };
}

export function TrendLineCustomizePreview() {
  const { values, replay } = useCustomize(DEFAULTS);
  return (
    <div className="w-full">
      <LineChart data={lineData} key={replay}>
        <Grid horizontal />
        <Line dataKey="value" strokeWidth={2} />
        <TrendLine dataKey="value" {...trendProps(values)} />
        <XAxis />
        <ChartTooltip />
      </LineChart>
    </div>
  );
}

function trendSnippet(values: Values) {
  const p = trendProps(values);
  const trend = jsx("TrendLine", [
    'dataKey="value"',
    prop("strokeStyle", p.strokeStyle, "dashed"),
    prop("stroke", p.stroke, "var(--chart-line-primary)"),
    prop("gradientStart", p.gradientStart),
    prop("gradientEnd", p.gradientEnd, "var(--chart-5)"),
    prop("strokeDasharray", p.strokeDasharray, "6,4"),
    prop("strokeWidth", p.strokeWidth, 2),
    prop("opacity", p.opacity, 1),
    prop("fadeEdges", p.fadeEdges, false),
    prop("fadeEdgesLength", p.fadeEdgesLength, 15),
  ]);
  return snippet(
    ["LineChart", "Grid", "Line", "TrendLine", "XAxis", "ChartTooltip"],
    jsx(
      "LineChart",
      ["data={data}"],
      [
        "<Grid horizontal />",
        '<Line dataKey="value" strokeWidth={2} />',
        trend,
        "<XAxis />",
        "<ChartTooltip />",
      ]
    )
  );
}

export function TrendLineCustomizeControls({
  controls,
}: {
  controls: CustomizeControl[];
}) {
  return (
    <CustomizePanel
      code={trendSnippet}
      controls={controls}
      defaults={DEFAULTS}
      onChange={(key, value, set, values) => {
        if (
          key === "trendLineStrokeStyle" &&
          values.trendLineFadeEdges === coupledFade(values.trendLineStrokeStyle)
        ) {
          set("trendLineFadeEdges", coupledFade(value));
        }
        set(key, value);
      }}
    />
  );
}

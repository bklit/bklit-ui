"use client";

import {
  ChartTooltip,
  Grid,
  Line,
  LineChart,
  type PatternPresetId,
  ReferenceArea,
  XAxis,
} from "@bklitui/ui/charts";
import { useCustomize } from "@/components/docs/customize/customize-context";
import { CustomizePanel } from "@/components/docs/customize/customize-panel";
import { jsx, prop, snippet } from "@/components/docs/customize/snippet";
import type { CustomizeControl } from "@/components/docs/customize/types";
import {
  buildLineChartDemoData,
  REFERENCE_AREA_DEMO,
} from "@/components/docs/line-chart-demo-data";

const chartData = buildLineChartDemoData();

const DEFAULTS = {
  referenceAreaY1: REFERENCE_AREA_DEMO.y1,
  referenceAreaY2: REFERENCE_AREA_DEMO.y2,
  fillKind: "pattern",
  pattern: REFERENCE_AREA_DEMO.pattern as string,
  patternColor: REFERENCE_AREA_DEMO.patternColor as string,
  patternScale: REFERENCE_AREA_DEMO.patternScale as number,
  fill: "color-mix(in oklch, var(--chart-foreground-muted) 12%, transparent)",
  referenceAreaStroke: REFERENCE_AREA_DEMO.stroke as string,
  referenceAreaStrokeStyle: "dashed",
  strokeWidth: 1,
  fadeEdges: true,
  referenceAreaShowMarkers: REFERENCE_AREA_DEMO.showMarkers as boolean,
  referenceAreaMarkerColor: "var(--chart-1)",
};

type Values = typeof DEFAULTS;

function areaProps(values: Values) {
  const patterned = values.fillKind === "pattern";
  return {
    y1: values.referenceAreaY1,
    y2: values.referenceAreaY2,
    fill: patterned ? undefined : values.fill,
    pattern: patterned ? (values.pattern as PatternPresetId) : undefined,
    patternColor: patterned ? values.patternColor : undefined,
    patternScale: patterned ? values.patternScale : undefined,
    patternStrokeWidth: patterned
      ? REFERENCE_AREA_DEMO.patternStrokeWidth
      : undefined,
    stroke: values.referenceAreaStroke,
    strokeStyle: values.referenceAreaStrokeStyle as "solid" | "dashed",
    strokeWidth: values.strokeWidth,
    fadeEdges: values.fadeEdges,
    showMarkers: values.referenceAreaShowMarkers,
    markerColor: values.referenceAreaShowMarkers
      ? values.referenceAreaMarkerColor
      : undefined,
    axisLabelColor: REFERENCE_AREA_DEMO.axisLabelColor,
  };
}

export function ReferenceAreaCustomizePreview() {
  const { values, replay } = useCustomize(DEFAULTS);
  return (
    <div className="w-full">
      <LineChart data={chartData} key={replay}>
        <Grid horizontal />
        <ReferenceArea {...areaProps(values)} />
        <Line dataKey="value" strokeWidth={2} />
        <XAxis />
        <ChartTooltip />
      </LineChart>
    </div>
  );
}

function referenceAreaSnippet(values: Values) {
  const p = areaProps(values);
  const area = jsx("ReferenceArea", [
    prop("y1", p.y1),
    prop("y2", p.y2),
    prop("fill", p.fill, DEFAULTS.fill),
    prop("pattern", p.pattern, "none"),
    prop("patternColor", p.patternColor),
    prop("patternScale", p.patternScale, 1),
    prop("patternStrokeWidth", p.patternStrokeWidth, 1),
    prop("stroke", p.stroke, "var(--chart-foreground-muted)"),
    prop("strokeStyle", p.strokeStyle, "dashed"),
    prop("strokeWidth", p.strokeWidth, 1),
    prop("fadeEdges", p.fadeEdges, true),
    prop("showMarkers", p.showMarkers, false),
    prop("markerColor", p.markerColor, "var(--chart-1)"),
  ]);
  return snippet(
    ["LineChart", "Grid", "ReferenceArea", "Line", "XAxis", "ChartTooltip"],
    jsx(
      "LineChart",
      ["data={data}"],
      [
        "<Grid horizontal />",
        area,
        '<Line dataKey="value" strokeWidth={2} />',
        "<XAxis />",
        "<ChartTooltip />",
      ]
    )
  );
}

export function ReferenceAreaCustomizeControls({
  controls,
}: {
  controls: CustomizeControl[];
}) {
  return (
    <CustomizePanel
      code={referenceAreaSnippet}
      controls={controls}
      defaults={DEFAULTS}
    />
  );
}

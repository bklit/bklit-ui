"use client";

import {
  ChartMarkers,
  ChartTooltip,
  Grid,
  Line,
  LineChart,
  XAxis,
} from "@bklitui/ui/charts";
import {
  curveFactory,
  curveImport,
  curveProp,
  fadeEdgesValue,
} from "@/components/docs/customize/curves";
import { useCustomize } from "@/components/docs/customize/customize-context";
import { CustomizePanel } from "@/components/docs/customize/customize-panel";
import { jsx, prop, snippet } from "@/components/docs/customize/snippet";
import type { CustomizeControl } from "@/components/docs/customize/types";
import {
  lineChartDocsData as chartData,
  lineChartDocsMarkers as demoMarkers,
} from "@/components/docs/line-chart-docs-data";
import { MarkerContentDemo } from "@/components/docs/marker-content-demo";

const DEFAULTS = {
  stroke: "var(--chart-line-primary)",
  curve: "natural",
  strokeWidth: 2.5,
  fadeEdges: "both",
  lineStrokeDash: "solid",
  showHighlight: true,
  seriesShowMarkers: false,
  gridHorizontal: true,
  gridVertical: false,
  showMarkers: true,
  showTooltip: true,
  showTooltipDatePill: true,
  tooltipDatePillVariant: "solid",
  showTooltipDots: true,
  tooltipDotVariant: "dot",
  animationDuration: 1100,
};

type Values = typeof DEFAULTS;

const DASH: Record<string, string | undefined> = {
  solid: undefined,
  dashed: "5 5",
  dotted: "1 5",
  dashDot: "12 4 2 4",
};

function lineProps(values: Values) {
  return {
    curve: curveFactory(values.curve),
    fadeEdges: fadeEdgesValue(values.fadeEdges),
    showHighlight: values.showHighlight,
    showMarkers: values.seriesShowMarkers,
    strokeDasharray: DASH[values.lineStrokeDash],
    strokeWidth: values.strokeWidth,
  };
}

export function LineChartCustomizePreview() {
  const { values, replay } = useCustomize(DEFAULTS);
  const line = lineProps(values);
  return (
    <div className="w-full">
      <LineChart
        animationDuration={values.animationDuration}
        data={chartData}
        key={replay}
      >
        {values.gridHorizontal || values.gridVertical ? (
          <Grid
            horizontal={values.gridHorizontal}
            vertical={values.gridVertical}
          />
        ) : null}
        <Line dataKey="users" stroke={values.stroke} {...line} />
        <Line
          dataKey="pageviews"
          stroke="var(--chart-line-secondary)"
          {...line}
        />
        {values.showMarkers ? <ChartMarkers items={demoMarkers} /> : null}
        <XAxis />
        {values.showTooltip ? (
          <ChartTooltip
            datePillVariant={values.tooltipDatePillVariant as "solid" | "glass"}
            dotVariant={values.tooltipDotVariant as "dot" | "ring"}
            showDatePill={values.showTooltipDatePill}
            showDots={values.showTooltipDots}
          >
            {values.showMarkers ? (
              <MarkerContentDemo markers={demoMarkers} />
            ) : null}
          </ChartTooltip>
        ) : null}
      </LineChart>
    </div>
  );
}

function lineSnippet(values: Values) {
  const lineAttrs = (dataKey: string, stroke: string) => [
    prop("dataKey", dataKey),
    prop("stroke", stroke),
    curveProp(values.curve),
    prop("strokeWidth", values.strokeWidth, 2.5),
    values.fadeEdges === "both"
      ? null
      : `fadeEdges={${JSON.stringify(fadeEdgesValue(values.fadeEdges))}}`,
    prop("strokeDasharray", DASH[values.lineStrokeDash]),
    prop("showHighlight", values.showHighlight, true),
    prop("showMarkers", values.seriesShowMarkers, false),
  ];
  const grid = values.gridHorizontal || values.gridVertical;
  const body = jsx(
    "LineChart",
    ["data={data}", prop("animationDuration", values.animationDuration, 1100)],
    [
      grid &&
        jsx("Grid", [
          prop("horizontal", values.gridHorizontal),
          prop("vertical", values.gridVertical, false),
        ]),
      jsx("Line", lineAttrs("users", values.stroke)),
      jsx("Line", lineAttrs("pageviews", "var(--chart-line-secondary)")),
      values.showMarkers && "<ChartMarkers items={markers} />",
      "<XAxis />",
      values.showTooltip &&
        jsx("ChartTooltip", [
          prop("showDatePill", values.showTooltipDatePill, true),
          prop("datePillVariant", values.tooltipDatePillVariant, "solid"),
          prop("showDots", values.showTooltipDots, true),
          prop("dotVariant", values.tooltipDotVariant, "dot"),
        ]),
    ]
  );
  return snippet(
    [
      "LineChart",
      grid && "Grid",
      "Line",
      values.showMarkers && "ChartMarkers",
      "XAxis",
      values.showTooltip && "ChartTooltip",
    ],
    body,
    { extraImports: [curveImport(values.curve)] }
  );
}

export function LineChartCustomizeControls({
  controls,
}: {
  controls: CustomizeControl[];
}) {
  return (
    <CustomizePanel
      code={lineSnippet}
      controls={controls}
      defaults={DEFAULTS}
    />
  );
}

"use client";

import { Area, AreaChart, ChartTooltip, Grid, XAxis } from "@bklitui/ui/charts";
import {
  curveFactory,
  curveImport,
  curveProp,
} from "@/components/docs/customize/curves";
import { useCustomize } from "@/components/docs/customize/customize-context";
import { CustomizePanel } from "@/components/docs/customize/customize-panel";
import { jsx, prop, snippet } from "@/components/docs/customize/snippet";
import type { CustomizeControl } from "@/components/docs/customize/types";

const DAY = 24 * 60 * 60 * 1000;
const chartData = [
  [12_000, 8500],
  [13_500, 9200],
  [11_000, 7800],
  [14_500, 10_100],
  [13_800, 9400],
  [15_200, 10_800],
  [16_000, 11_200],
  [14_800, 10_500],
  [15_500, 10_900],
  [14_200, 9800],
  [16_800, 11_800],
  [17_500, 12_400],
  [16_200, 11_500],
  [15_800, 11_200],
  [17_200, 12_100],
  [18_500, 13_200],
  [17_800, 12_600],
  [16_500, 11_700],
  [19_200, 13_800],
  [18_800, 13_400],
  [17_500, 12_400],
  [19_800, 14_200],
  [20_500, 14_800],
  [19_200, 13_600],
  [21_000, 15_200],
  [21_800, 15_800],
  [20_500, 14_600],
  [22_500, 16_200],
  [23_200, 16_800],
  [24_000, 17_400],
].map(([revenue, costs], i) => ({
  date: new Date(Date.now() - (29 - i) * DAY),
  revenue,
  costs,
}));

const SECONDARY = "var(--chart-line-secondary)";

const DEFAULTS = {
  fill: "var(--chart-line-primary)",
  fillOpacity: 0.3,
  curve: "monotoneX",
  strokeWidth: 2,
  showLine: true,
  fadeLeft: 15,
  fadeRight: 15,
  areaStacked: false,
  seriesShowMarkers: false,
  gridHorizontal: true,
  gridVertical: false,
  showTooltipDatePill: true,
  tooltipDatePillVariant: "solid",
  showCrosshair: true,
  showTooltipDots: true,
  tooltipDotVariant: "dot",
  animationDuration: 1100,
};

type Values = typeof DEFAULTS;

function fadeEdges(values: Values) {
  return { left: values.fadeLeft, right: values.fadeRight };
}

/** `fadeEdges` as JSX, or null when it's the component default (off). */
function fadeEdgesAttr(values: Values) {
  const { fadeLeft: left, fadeRight: right } = values;
  if (left === 0 && right === 0) {
    return null;
  }
  if (left === 15 && right === 15) {
    return "fadeEdges";
  }
  return `fadeEdges={{ left: ${left}, right: ${right} }}`;
}

const money = (value: unknown) => `$${(value as number).toLocaleString()}`;

export function AreaChartCustomizePreview() {
  const { values, replay } = useCustomize(DEFAULTS);
  const area = {
    curve: curveFactory(values.curve),
    fadeEdges: fadeEdges(values),
    fillOpacity: values.fillOpacity,
    showLine: values.showLine,
    showMarkers: values.seriesShowMarkers,
    strokeWidth: values.strokeWidth,
  };
  return (
    <div className="w-full">
      <AreaChart
        animationDuration={values.animationDuration}
        data={chartData}
        key={replay}
        stacked={values.areaStacked}
      >
        {values.gridHorizontal || values.gridVertical ? (
          <Grid
            horizontal={values.gridHorizontal}
            vertical={values.gridVertical}
          />
        ) : null}
        <Area dataKey="revenue" fill={values.fill} {...area} />
        <Area dataKey="costs" fill={SECONDARY} {...area} />
        <XAxis />
        <ChartTooltip
          datePillVariant={values.tooltipDatePillVariant as "solid" | "glass"}
          dotVariant={values.tooltipDotVariant as "dot" | "ring"}
          rows={(point) => [
            {
              color: values.fill,
              label: "Revenue",
              value: money(point.revenue),
            },
            { color: SECONDARY, label: "Costs", value: money(point.costs) },
          ]}
          showCrosshair={values.showCrosshair}
          showDatePill={values.showTooltipDatePill}
          showDots={values.showTooltipDots}
        />
      </AreaChart>
    </div>
  );
}

function areaChartSnippet(values: Values) {
  const areaAttrs = (dataKey: string, fill: string) => [
    prop("dataKey", dataKey),
    prop("fill", fill),
    prop("fillOpacity", values.fillOpacity, 0.4),
    curveProp(values.curve, "monotoneX"),
    prop("strokeWidth", values.strokeWidth, 2),
    prop("showLine", values.showLine, true),
    fadeEdgesAttr(values),
    prop("showMarkers", values.seriesShowMarkers, false),
  ];
  const grid = values.gridHorizontal || values.gridVertical;
  const body = jsx(
    "AreaChart",
    [
      "data={data}",
      prop("stacked", values.areaStacked, false),
      prop("animationDuration", values.animationDuration, 1100),
    ],
    [
      grid &&
        jsx("Grid", [
          prop("horizontal", values.gridHorizontal),
          prop("vertical", values.gridVertical, false),
        ]),
      jsx("Area", areaAttrs("revenue", values.fill)),
      jsx("Area", areaAttrs("costs", SECONDARY)),
      "<XAxis />",
      jsx("ChartTooltip", [
        prop("showDatePill", values.showTooltipDatePill, true),
        prop("datePillVariant", values.tooltipDatePillVariant, "solid"),
        prop("showCrosshair", values.showCrosshair, true),
        prop("showDots", values.showTooltipDots, true),
        prop("dotVariant", values.tooltipDotVariant, "dot"),
      ]),
    ]
  );
  return snippet(
    ["AreaChart", grid && "Grid", "Area", "XAxis", "ChartTooltip"],
    body,
    { extraImports: [curveImport(values.curve, "monotoneX")] }
  );
}

export function AreaChartCustomizeControls({
  controls,
}: {
  controls: CustomizeControl[];
}) {
  return (
    <CustomizePanel
      code={areaChartSnippet}
      controls={controls}
      defaults={DEFAULTS}
    />
  );
}

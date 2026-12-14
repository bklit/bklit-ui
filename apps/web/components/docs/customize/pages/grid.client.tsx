"use client";

import { ChartTooltip, Grid, Line, LineChart, XAxis } from "@bklitui/ui/charts";
import { useCustomize } from "@/components/docs/customize/customize-context";
import { CustomizePanel } from "@/components/docs/customize/customize-panel";
import { jsx, prop, snippet } from "@/components/docs/customize/snippet";
import type { CustomizeControl } from "@/components/docs/customize/types";

const DAY = 24 * 60 * 60 * 1000;
const chartData = [1200, 1450, 1380, 1620, 1850, 1750, 2100, 2320].map(
  (value, i) => ({ date: new Date(Date.now() - (29 - i * 4) * DAY), value })
);

const DEFAULTS = {
  gridHorizontal: true,
  gridVertical: true,
  gridNumTicksRows: 5,
  gridNumTicksColumns: 10,
  gridStroke: "var(--chart-grid)",
  gridStrokeOpacity: 1,
  gridStrokeWidth: 1,
  gridDash: "dashed",
  gridFadeHorizontal: false,
  gridFadeVertical: false,
  gridHideHorizontalEdgeLines: false,
  gridHideVerticalEdgeLines: false,
};

type Values = typeof DEFAULTS;

const DASH: Record<string, string> = {
  dashed: "4,4",
  dotted: "1,3",
  solid: "",
};

function gridProps(values: Values) {
  return {
    horizontal: values.gridHorizontal,
    vertical: values.gridVertical,
    numTicksRows: values.gridNumTicksRows,
    numTicksColumns: values.gridNumTicksColumns,
    stroke: values.gridStroke,
    strokeOpacity: values.gridStrokeOpacity,
    strokeWidth: values.gridStrokeWidth,
    strokeDasharray: DASH[values.gridDash] ?? "4,4",
    fadeHorizontal: values.gridFadeHorizontal,
    fadeVertical: values.gridFadeVertical,
    hideHorizontalEdgeLines: values.gridHideHorizontalEdgeLines,
    hideVerticalEdgeLines: values.gridHideVerticalEdgeLines,
  };
}

export function GridCustomizePreview() {
  const { values, replay } = useCustomize(DEFAULTS);
  return (
    <div className="w-full">
      <LineChart data={chartData} key={replay}>
        <Grid {...gridProps(values)} />
        <Line dataKey="value" />
        <XAxis />
        <ChartTooltip />
      </LineChart>
    </div>
  );
}

function gridSnippet(values: Values) {
  const p = gridProps(values);
  const grid = jsx("Grid", [
    prop("horizontal", p.horizontal, false),
    p.horizontal ? null : "horizontal={false}",
    prop("vertical", p.vertical, false),
    prop("numTicksRows", p.numTicksRows, 5),
    prop("numTicksColumns", p.numTicksColumns, 10),
    prop("stroke", p.stroke, "var(--chart-grid)"),
    prop("strokeOpacity", p.strokeOpacity, 1),
    prop("strokeWidth", p.strokeWidth, 1),
    prop("strokeDasharray", p.strokeDasharray, "4,4"),
    prop("fadeHorizontal", p.fadeHorizontal, true),
    prop("fadeVertical", p.fadeVertical, false),
    prop("hideHorizontalEdgeLines", p.hideHorizontalEdgeLines, false),
    prop("hideVerticalEdgeLines", p.hideVerticalEdgeLines, false),
  ]);
  return snippet(
    ["LineChart", "Grid", "Line", "XAxis", "ChartTooltip"],
    jsx(
      "LineChart",
      ["data={data}"],
      [grid, '<Line dataKey="value" />', "<XAxis />", "<ChartTooltip />"]
    )
  );
}

export function GridCustomizeControls({
  controls,
}: {
  controls: CustomizeControl[];
}) {
  return (
    <CustomizePanel
      code={gridSnippet}
      controls={controls}
      defaults={DEFAULTS}
    />
  );
}

"use client";

import {
  Bar,
  BarChart,
  BarTick,
  BarWhisker,
  BarXAxis,
  BarYAxis,
  boxPlotData,
  ChartTooltip,
  Grid,
  PatternPreset,
  type PatternPresetId,
  YAxis,
} from "@bklitui/ui/charts";
import { useMemo } from "react";
import {
  boxPlotTooltipRows,
  latencyRows,
} from "@/components/charts/box-plot/box-plot-examples";
import { useCustomize } from "@/components/docs/customize/customize-context";
import { CustomizePanel } from "@/components/docs/customize/customize-panel";
import { jsx, prop, snippet } from "@/components/docs/customize/snippet";
import type { CustomizeControl } from "@/components/docs/customize/types";

const PATTERN_ID = "box-plot-customize-pattern";
const PATTERN_COLOR = "rgba(0,0,0,0.35)";
const DASH = "4 3";
const VERTICAL_MARGIN = { top: 16, right: 8, bottom: 40, left: 56 };
const HORIZONTAL_MARGIN = { top: 8, right: 16, bottom: 8, left: 72 };

const DEFAULTS = {
  barOrientation: "vertical",
  boxPlotFill: "var(--chart-line-primary)",
  boxPlotRowColors: false,
  boxPlotPattern: "diagonal-up",
  boxPlotRadius: 4,
  barGap: 0.2,
  boxPlotWhiskerRule: "iqr",
  boxPlotWhiskerDashed: false,
  boxPlotWhiskerCapWidth: 0.5,
  boxPlotShowOutliers: true,
  boxPlotMedianStrokeWidth: 2,
  gridHorizontal: true,
  barShowCrosshair: false,
  animationDuration: 1100,
};

type Values = typeof DEFAULTS;

// biome-ignore lint/suspicious/noTemplateCurlyInString: JSX source for Copy code
const Y_AXIS_SNIPPET = "<YAxis formatValue={(v) => `${v} ms`} />";

const ms = (value: number) => `${Math.round(value)} ms`;

function showOutliers(values: Values) {
  return values.boxPlotWhiskerRule === "iqr" && values.boxPlotShowOutliers;
}

export function BoxPlotChartCustomizePreview() {
  const { values, replay } = useCustomize(DEFAULTS);
  const horizontal = values.barOrientation === "horizontal";
  const data = useMemo(
    () =>
      boxPlotData(latencyRows, {
        whisker: values.boxPlotWhiskerRule === "minmax" ? "minmax" : 1.5,
      }),
    [values.boxPlotWhiskerRule]
  );
  const pattern = values.boxPlotPattern !== "none";
  const rowColors = values.boxPlotRowColors;
  return (
    <div className="w-full">
      <BarChart
        animationDuration={values.animationDuration}
        barGap={values.barGap}
        data={data}
        key={replay}
        margin={horizontal ? HORIZONTAL_MARGIN : VERTICAL_MARGIN}
        orientation={horizontal ? "horizontal" : "vertical"}
        xDataKey="endpoint"
      >
        {pattern ? (
          <PatternPreset
            color={PATTERN_COLOR}
            id={PATTERN_ID}
            preset={values.boxPlotPattern as PatternPresetId}
            scale={1.5}
          />
        ) : null}
        {values.gridHorizontal ? <Grid horizontal /> : null}
        <BarWhisker
          capWidth={values.boxPlotWhiskerCapWidth}
          colorKey={rowColors ? "color" : undefined}
          highKey="boxMax"
          lowKey="boxMin"
          outliersKey={showOutliers(values) ? "boxOutliers" : undefined}
          strokeDasharray={values.boxPlotWhiskerDashed ? DASH : undefined}
        />
        <Bar
          baseKey="boxQ1"
          colorKey={rowColors ? "color" : undefined}
          dataKey="boxQ3"
          fill={values.boxPlotFill}
          insideStrokeWidth={1}
          lineCap={values.boxPlotRadius}
          pattern={pattern ? `url(#${PATTERN_ID})` : undefined}
        />
        <BarTick
          strokeWidth={values.boxPlotMedianStrokeWidth}
          valueKey="boxMedian"
        />
        {horizontal ? <BarYAxis /> : <YAxis formatValue={ms} />}
        {horizontal ? null : <BarXAxis />}
        <ChartTooltip
          dotColor={rowColors ? (p) => String(p.color) : undefined}
          rows={(p) =>
            boxPlotTooltipRows(
              p,
              rowColors ? String(p.color) : values.boxPlotFill
            )
          }
          showCrosshair={values.barShowCrosshair}
        />
      </BarChart>
    </div>
  );
}

function boxPlotSnippet(values: Values) {
  const horizontal = values.barOrientation === "horizontal";
  const pattern = values.boxPlotPattern !== "none";
  const rowColors = values.boxPlotRowColors;
  const margin = horizontal ? HORIZONTAL_MARGIN : VERTICAL_MARGIN;
  const dataLine =
    values.boxPlotWhiskerRule === "minmax"
      ? 'const data = boxPlotData(rows, { whisker: "minmax" });'
      : "const data = boxPlotData(rows);";
  const body = jsx(
    "BarChart",
    [
      "data={data}",
      'xDataKey="endpoint"',
      horizontal ? 'orientation="horizontal"' : null,
      `margin={{ top: ${margin.top}, right: ${margin.right}, bottom: ${margin.bottom}, left: ${margin.left} }}`,
      prop("barGap", values.barGap, 0.2),
      prop("animationDuration", values.animationDuration, 1100),
    ],
    [
      pattern &&
        `<PatternPreset id="box-pattern" preset="${values.boxPlotPattern}" color="${PATTERN_COLOR}" scale={1.5} />`,
      values.gridHorizontal && "<Grid horizontal />",
      jsx("BarWhisker", [
        'lowKey="boxMin"',
        'highKey="boxMax"',
        showOutliers(values) ? 'outliersKey="boxOutliers"' : null,
        rowColors ? 'colorKey="color"' : null,
        prop("capWidth", values.boxPlotWhiskerCapWidth, 0.5),
        values.boxPlotWhiskerDashed ? `strokeDasharray="${DASH}"` : null,
      ]),
      jsx("Bar", [
        'baseKey="boxQ1"',
        'dataKey="boxQ3"',
        prop("fill", values.boxPlotFill, "var(--chart-line-primary)"),
        rowColors ? 'colorKey="color"' : null,
        prop("lineCap", values.boxPlotRadius),
        pattern ? 'pattern="url(#box-pattern)"' : null,
        "insideStrokeWidth={1}",
      ]),
      jsx("BarTick", [
        'valueKey="boxMedian"',
        prop("strokeWidth", values.boxPlotMedianStrokeWidth, 2),
      ]),
      horizontal ? "<BarYAxis />" : Y_AXIS_SNIPPET,
      horizontal ? null : "<BarXAxis />",
      jsx("ChartTooltip", [
        prop("showCrosshair", values.barShowCrosshair, false),
        rowColors ? "dotColor={(p) => String(p.color)}" : null,
      ]),
    ]
  );
  return snippet(
    [
      "BarChart",
      "boxPlotData",
      pattern && "PatternPreset",
      values.gridHorizontal && "Grid",
      "BarWhisker",
      "Bar",
      "BarTick",
      horizontal ? "BarYAxis" : "YAxis",
      horizontal ? null : "BarXAxis",
      "ChartTooltip",
    ],
    `${dataLine}\n\n${body}`
  );
}

export function BoxPlotChartCustomizeControls({
  controls,
}: {
  controls: CustomizeControl[];
}) {
  return (
    <CustomizePanel
      code={boxPlotSnippet}
      controls={controls}
      defaults={DEFAULTS}
    />
  );
}

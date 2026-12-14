"use client";

import {
  ChartTooltip,
  Grid,
  Line,
  LineChart,
  ProfitLossLegend,
  ProfitLossLegendHoverProvider,
  ProfitLossLine,
  profitLossColor,
  resolveProfitLossTooltipLabel,
  XAxis,
} from "@bklitui/ui/charts";
import { curveLinear } from "d3-shape";
import { useMemo, useState } from "react";
import {
  CURVES,
  curveFactory,
  curveProp,
  fadeEdgesValue,
} from "@/components/docs/customize/curves";
import { useCustomize } from "@/components/docs/customize/customize-context";
import { CustomizePanel } from "@/components/docs/customize/customize-panel";
import { varyRows } from "@/components/docs/customize/data-variants";
import { jsx, prop, snippet } from "@/components/docs/customize/snippet";
import type { CustomizeControl } from "@/components/docs/customize/types";
import {
  PROFIT_LOSS_DATA_KEY,
  profitLossLineDocsData,
} from "@/components/docs/profit-loss-line-docs-data";
import { Button } from "@/components/ui/button";

const DEFAULTS = {
  curve: "monotoneX",
  strokeWidth: 2.5,
  fadeEdges: "both",
  showZeroLine: true,
  zeroLineStroke: "var(--foreground)",
  zeroLineStyle: "dashed",
  gridHorizontal: true,
  gridVertical: false,
  showTooltipDatePill: true,
  showTooltipDots: true,
  showCrosshair: true,
  crosshairFollowsValue: true,
  showLegend: true,
  animationDuration: 1100,
  animate: true,
  dataset: 0,
};

type Values = typeof DEFAULTS;

const pnlOf = (point: Record<string, unknown>) =>
  (point[PROFIT_LOSS_DATA_KEY] as number) ?? 0;

export function ProfitLossLineCustomizePreview() {
  const { values, replay } = useCustomize(DEFAULTS);
  const data = useMemo(
    () =>
      varyRows(profitLossLineDocsData, [PROFIT_LOSS_DATA_KEY], values.dataset),
    [values.dataset]
  );
  const [legendHoveredIndex, setLegendHoveredIndex] = useState<number | null>(
    null
  );
  const fadeEdges = fadeEdgesValue(values.fadeEdges);
  return (
    <div className="flex w-full flex-col gap-2">
      <LineChart
        animationDuration={values.animationDuration}
        data={data}
        key={replay}
      >
        <Grid
          highlightRowStroke={values.zeroLineStroke}
          highlightRowStrokeDasharray={
            values.zeroLineStyle === "dashed" ? "4,4" : "0"
          }
          highlightRowStrokeOpacity={0.35}
          highlightRowValues={values.showZeroLine ? [0] : undefined}
          horizontal={values.gridHorizontal}
          vertical={values.gridVertical}
        />
        <Line
          curve={curveLinear}
          dataKey={PROFIT_LOSS_DATA_KEY}
          fadeEdges={false}
          showHighlight={false}
          stroke="transparent"
          strokeWidth={0}
        />
        <ProfitLossLegendHoverProvider hoveredIndex={legendHoveredIndex}>
          <ProfitLossLine
            animate={values.animate}
            curve={curveFactory(values.curve)}
            dataKey={PROFIT_LOSS_DATA_KEY}
            fadeEdges={fadeEdges}
            strokeWidth={values.strokeWidth}
          />
        </ProfitLossLegendHoverProvider>
        <XAxis />
        <ChartTooltip
          indicatorColor={
            values.crosshairFollowsValue
              ? (point) => profitLossColor(pnlOf(point))
              : undefined
          }
          rows={(point) => [
            {
              color: profitLossColor(pnlOf(point)),
              label: resolveProfitLossTooltipLabel(""),
              value: pnlOf(point),
            },
          ]}
          showCrosshair={values.showCrosshair}
          showDatePill={values.showTooltipDatePill}
          showDots={values.showTooltipDots}
        />
      </LineChart>
      {values.showLegend ? (
        <ProfitLossLegend
          align="center"
          hoveredIndex={legendHoveredIndex}
          onHoverChange={setLegendHoveredIndex}
        />
      ) : null}
    </div>
  );
}

/** Registers the series for the y-domain and tooltip; `ProfitLossLine` draws it. */
const HIDDEN_LINE = jsx("Line", [
  "curve={curveLinear}",
  'dataKey="pnl"',
  "fadeEdges={false}",
  "showHighlight={false}",
  'stroke="transparent"',
  "strokeWidth={0}",
]);

/** The hidden `Line` always needs `curveLinear`; add the visible curve. */
function d3Import(curve: string) {
  const names = new Set(["curveLinear", CURVES[curve]?.name ?? "curveLinear"]);
  return `import { ${[...names].join(", ")} } from "d3-shape";`;
}

function profitLossSnippet(values: Values) {
  const fade = fadeEdgesValue(values.fadeEdges);
  let fadeAttr: string | null = null;
  if (fade === true) {
    fadeAttr = "fadeEdges";
  } else if (fade !== false) {
    fadeAttr = `fadeEdges="${fade}"`;
  }
  const grid = jsx("Grid", [
    prop("horizontal", values.gridHorizontal, false),
    values.gridHorizontal ? null : "horizontal={false}",
    prop("vertical", values.gridVertical, false),
    values.showZeroLine && "highlightRowValues={[0]}",
    values.showZeroLine && prop("highlightRowStroke", values.zeroLineStroke),
    values.showZeroLine &&
      values.zeroLineStyle === "dashed" &&
      prop("highlightRowStrokeDasharray", "4,4"),
    values.showZeroLine && "highlightRowStrokeOpacity={0.35}",
  ]);
  const line = jsx("ProfitLossLine", [
    `dataKey="pnl"`,
    curveProp(values.curve, "linear"),
    prop("strokeWidth", values.strokeWidth, 2.5),
    prop("animate", values.animate, true),
    fadeAttr,
  ]);
  const tooltip = jsx("ChartTooltip", [
    prop("showDatePill", values.showTooltipDatePill, true),
    prop("showDots", values.showTooltipDots, true),
    prop("showCrosshair", values.showCrosshair, true),
    values.crosshairFollowsValue &&
      values.showCrosshair &&
      "indicatorColor={(point) => profitLossColor(point.pnl as number)}",
    'rows={(point) => [\n  {\n    color: profitLossColor(point.pnl as number),\n    label: "Profit/Loss",\n    value: point.pnl as number,\n  },\n]}',
  ]);
  const chart = jsx(
    "LineChart",
    ["data={data}", prop("animationDuration", values.animationDuration, 1100)],
    [grid, HIDDEN_LINE, line, "<XAxis />", tooltip]
  );
  const body = values.showLegend
    ? `<div className="flex flex-col gap-2">\n${chart
        .split("\n")
        .map((l) => `  ${l}`)
        .join("\n")}\n  <ProfitLossLegend align="center" />\n</div>`
    : chart;
  return snippet(
    [
      "LineChart",
      "Grid",
      "Line",
      "ProfitLossLine",
      "XAxis",
      "ChartTooltip",
      "profitLossColor",
      values.showLegend && "ProfitLossLegend",
    ],
    body,
    { extraImports: [d3Import(values.curve)] }
  );
}

export function ProfitLossLineCustomizeControls({
  controls,
}: {
  controls: CustomizeControl[];
}) {
  return (
    <CustomizePanel
      actions={({ set, values: current }) => (
        <Button
          onClick={() => set("dataset", current.dataset + 1)}
          size="xs"
          variant="outline"
        >
          New data
        </Button>
      )}
      code={profitLossSnippet}
      controls={controls}
      defaults={DEFAULTS}
    />
  );
}

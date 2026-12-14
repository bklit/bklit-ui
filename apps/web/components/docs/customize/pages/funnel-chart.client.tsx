"use client";

import { FunnelChart } from "@bklitui/ui/charts";
import { useCustomize } from "@/components/docs/customize/customize-context";
import { CustomizePanel } from "@/components/docs/customize/customize-panel";
import { jsx, prop, snippet } from "@/components/docs/customize/snippet";
import type { CustomizeControl } from "@/components/docs/customize/types";

const funnelData = [
  { label: "Visitors", value: 12_400, displayValue: "12.4k" },
  { label: "Leads", value: 6800, displayValue: "6.8k" },
  { label: "Qualified", value: 3200, displayValue: "3.2k" },
  { label: "Proposals", value: 1500, displayValue: "1.5k" },
  { label: "Closed", value: 620, displayValue: "620" },
];

const DEFAULTS = {
  color: "var(--chart-1)",
  funnelOrientation: "horizontal",
  funnelEdges: "curved",
  funnelLayers: 3,
  funnelGap: 4,
  funnelShowValues: true,
  funnelShowPercentage: true,
  funnelShowLabels: true,
  funnelLabelLayout: "spread",
  funnelLabelOrientation: "auto",
  funnelLabelAlign: "center",
  funnelGridBands: false,
  funnelGridLines: false,
  staggerDelay: 0.12,
};

type Values = typeof DEFAULTS;

function gridValue(values: Values) {
  if (!(values.funnelGridBands || values.funnelGridLines)) {
    return false;
  }
  return { bands: values.funnelGridBands, lines: values.funnelGridLines };
}

function labelOrientation(values: Values) {
  return values.funnelLabelLayout === "grouped" &&
    values.funnelLabelOrientation !== "auto"
    ? (values.funnelLabelOrientation as "vertical" | "horizontal")
    : undefined;
}

export function FunnelChartCustomizePreview() {
  const { values, replay } = useCustomize(DEFAULTS);
  const grouped = values.funnelLabelLayout === "grouped";
  return (
    <FunnelChart
      color={values.color}
      data={funnelData}
      edges={values.funnelEdges as "curved" | "straight"}
      gap={values.funnelGap}
      grid={gridValue(values)}
      key={replay}
      labelAlign={
        grouped
          ? (values.funnelLabelAlign as "center" | "start" | "end")
          : undefined
      }
      labelLayout={values.funnelLabelLayout as "spread" | "grouped"}
      labelOrientation={labelOrientation(values)}
      layers={values.funnelLayers}
      orientation={values.funnelOrientation as "horizontal" | "vertical"}
      showLabels={values.funnelShowLabels}
      showPercentage={values.funnelShowPercentage}
      showValues={values.funnelShowValues}
      staggerDelay={values.staggerDelay}
    />
  );
}

function funnelSnippet(values: Values) {
  const grouped = values.funnelLabelLayout === "grouped";
  const grid = gridValue(values);
  let gridAttr: string | null = null;
  if (grid) {
    const parts = [
      grid.bands ? null : "bands: false",
      grid.lines ? null : "lines: false",
    ].filter(Boolean);
    gridAttr = parts.length > 0 ? `grid={{ ${parts.join(", ")} }}` : "grid";
  }
  return snippet(
    ["FunnelChart"],
    jsx("FunnelChart", [
      "data={data}",
      prop("orientation", values.funnelOrientation, "horizontal"),
      prop("color", values.color, "var(--chart-1)"),
      prop("layers", values.funnelLayers, 3),
      prop("gap", values.funnelGap, 4),
      prop("edges", values.funnelEdges, "curved"),
      prop("showValues", values.funnelShowValues, true),
      prop("showPercentage", values.funnelShowPercentage, true),
      prop("showLabels", values.funnelShowLabels, true),
      prop("labelLayout", values.funnelLabelLayout, "spread"),
      prop("labelOrientation", labelOrientation(values)),
      grouped ? prop("labelAlign", values.funnelLabelAlign, "center") : null,
      gridAttr,
      prop("staggerDelay", values.staggerDelay, 0.12),
    ])
  );
}

export function FunnelChartCustomizeControls({
  controls,
}: {
  controls: CustomizeControl[];
}) {
  return (
    <CustomizePanel
      code={funnelSnippet}
      controls={controls}
      defaults={DEFAULTS}
    />
  );
}

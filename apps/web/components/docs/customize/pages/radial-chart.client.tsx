"use client";

import type { RadialSeries } from "@bklitui/ui/charts";
import { useMemo } from "react";
import { RadialDotBarExample } from "@/components/charts/radial/dot-bar-example";
import { pullRequestSeries } from "@/components/charts/radial/pull-request-day-data";
import { useCustomize } from "@/components/docs/customize/customize-context";
import { CustomizePanel } from "@/components/docs/customize/customize-panel";
import { jsx, prop, snippet } from "@/components/docs/customize/snippet";
import type { CustomizeControl } from "@/components/docs/customize/types";

const DEFAULTS = {
  palette: "chart",
  radialRows: 14,
  radialDotSize: 0.44,
  radialDotLayout: "grid",
  radialGhost: true,
  radialAnnotations: true,
  radialScrubberVariant: "solid",
  radialAxisCircle: true,
  radialCenterGradient: false,
  showLegend: true,
  radialLegendValues: true,
  radialFadedOpacity: 0.2,
};

type Values = typeof DEFAULTS;

type Palette = readonly [string, string, string];

const DEFAULT_PALETTE: Palette = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
];

const PALETTES: Record<string, Palette> = {
  chart: DEFAULT_PALETTE,
  warm: ["var(--chart-3)", "var(--chart-4)", "var(--chart-5)"],
  status: [
    "var(--chart-positive)",
    "var(--chart-line-secondary)",
    "var(--chart-negative)",
  ],
  mono: ["var(--foreground)", "var(--muted-foreground)", "var(--chart-1)"],
};

function seriesFor(palette: string): RadialSeries[] {
  const colors = PALETTES[palette] ?? DEFAULT_PALETTE;
  return pullRequestSeries.map((s, i) => ({ ...s, color: colors[i] }));
}

export function RadialChartCustomizePreview() {
  const { values, replay } = useCustomize(DEFAULTS);
  const series = useMemo(() => seriesFor(values.palette), [values.palette]);
  return (
    <RadialDotBarExample
      annotate={values.radialAnnotations}
      axisProps={{
        centerGradient: values.radialCenterGradient,
        showCircle: values.radialAxisCircle,
      }}
      dotBarProps={{
        dotSize: values.radialDotSize,
        fadedOpacity: values.radialFadedOpacity,
        layout: values.radialDotLayout as "grid" | "columns",
        rows: values.radialRows,
      }}
      ghost={values.radialGhost}
      key={replay}
      legend={values.showLegend}
      legendProps={{ showValues: values.radialLegendValues }}
      scrubberProps={{
        variant: values.radialScrubberVariant as
          | "solid"
          | "dashed"
          | "gradient",
      }}
      series={series}
    />
  );
}

function radialSnippet(values: Values) {
  const colors = PALETTES[values.palette] ?? DEFAULT_PALETTE;
  const seriesBlock = `const series = [
  { dataKey: "merged", label: "Merged", color: "${colors[0]}", rampFrom: 0.4 },
  { dataKey: "ready", label: "Ready for merge", color: "${colors[1]}" },
  { dataKey: "draft", label: "Draft", color: "${colors[2]}", emphasize: true },
];`;
  const body = jsx(
    "RadialChart",
    ["data={data}", 'xDataKey="time"', "series={series}"],
    [
      jsx("RadialAxis", [
        prop("showCircle", values.radialAxisCircle, true),
        prop("centerGradient", values.radialCenterGradient, false),
      ]),
      jsx("RadialDotBar", [
        values.radialGhost && 'ghostDataKey="yesterday"',
        values.radialAnnotations &&
          `annotations={[{ index: 8, label: "02:14", color: "${colors[2]}" }]}`,
        prop("rows", values.radialRows, 14),
        prop("dotSize", values.radialDotSize, 0.44),
        prop("layout", values.radialDotLayout, "grid"),
        values.showLegend &&
          prop("fadedOpacity", values.radialFadedOpacity, 0.2),
      ]),
      jsx("RadialScrubber", [
        prop("variant", values.radialScrubberVariant, "solid"),
      ]),
      "<RadialCenter />",
      values.showLegend &&
        jsx("RadialLegend", [
          prop("showValues", values.radialLegendValues, true),
        ]),
    ]
  );
  return snippet(
    [
      "RadialAxis",
      "RadialCenter",
      "RadialChart",
      "RadialDotBar",
      values.showLegend && "RadialLegend",
      "RadialScrubber",
    ],
    `${seriesBlock}\n\n${body}`
  );
}

export function RadialChartCustomizeControls({
  controls,
}: {
  controls: CustomizeControl[];
}) {
  return (
    <CustomizePanel
      code={radialSnippet}
      controls={controls}
      defaults={DEFAULTS}
    />
  );
}

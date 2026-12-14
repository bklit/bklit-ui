"use client";

import {
  HEATMAP_DEFAULT_LEVEL_COLORS,
  HEATMAP_DEFAULT_LEVEL_STYLES,
  HeatmapCells,
  HeatmapChart,
  HeatmapInteractionBoundary,
  HeatmapInteractionProvider,
  HeatmapLegend,
  type HeatmapLevelColors,
  HeatmapSeparator,
  HeatmapTooltip,
  type HeatmapWeekStartDay,
  HeatmapXAxis,
  HeatmapYAxis,
  levelStylesFromColors,
} from "@bklitui/ui/charts";
import { useMemo } from "react";
import { useCustomize } from "@/components/docs/customize/customize-context";
import { CustomizePanel } from "@/components/docs/customize/customize-panel";
import { jsx, prop, snippet } from "@/components/docs/customize/snippet";
import type {
  CustomizeColorControl,
  CustomizeControl,
} from "@/components/docs/customize/types";
import { getHeatmapDemoData } from "@/lib/heatmap-demo-data";

const EMPTY = HEATMAP_DEFAULT_LEVEL_COLORS[0];

/** Less → More ramp from the empty cell colour to `color`. */
function ramp(color: string): HeatmapLevelColors {
  const mix = (pct: number) =>
    `color-mix(in oklch, ${color} ${pct}%, ${EMPTY})`;
  return [EMPTY, mix(35), mix(60), mix(80), color];
}

const PALETTES: Record<string, HeatmapLevelColors> = {
  scale: HEATMAP_DEFAULT_LEVEL_COLORS,
  "var(--chart-1)": ramp("var(--chart-1)"),
  "var(--chart-2)": ramp("var(--chart-2)"),
  "var(--chart-3)": ramp("var(--chart-3)"),
  "var(--chart-4)": ramp("var(--chart-4)"),
  "var(--chart-5)": ramp("var(--chart-5)"),
};

function paletteColors(palette: string): HeatmapLevelColors {
  return PALETTES[palette] ?? HEATMAP_DEFAULT_LEVEL_COLORS;
}

const PALETTE_CONTROL: CustomizeColorControl = {
  type: "color",
  key: "palette",
  label: "Level colours",
  options: Object.entries(PALETTES).map(([value, colors]) => ({
    value,
    label: value === "scale" ? "Chart scale" : `Chart ${value.slice(-2, -1)}`,
    colors: colors.slice(1),
  })),
};

const DEFAULTS = {
  palette: "scale",
  heatmapGap: 2,
  heatmapCornerRadius: 2,
  heatmapWeekStartDay: "0",
  heatmapYAxisTickFilter: "odd",
  heatmapYAxisLabelFormat: "full",
  heatmapSeparatorGroupBy: "off",
  heatmapSeparatorEvery: 4,
  heatmapSeparatorShowLabels: false,
  heatmapCellsInactiveOpacity: 1,
  heatmapCellsInactiveScale: 1,
  showLegend: true,
  heatmapLegendVariant: "swatches",
  showTooltip: true,
  animationDuration: 1100,
};

type Values = typeof DEFAULTS;

function separator(values: Values) {
  if (values.heatmapSeparatorGroupBy === "quarter") {
    return (
      <HeatmapSeparator
        groupBy="quarter"
        showLabels={values.heatmapSeparatorShowLabels}
      />
    );
  }
  if (values.heatmapSeparatorGroupBy === "every") {
    return <HeatmapSeparator every={values.heatmapSeparatorEvery} />;
  }
  return null;
}

export function HeatmapChartCustomizePreview() {
  const { values, replay } = useCustomize(DEFAULTS);
  const data = useMemo(() => getHeatmapDemoData(), []);
  const levelStyles = useMemo(
    () =>
      values.palette === "scale"
        ? HEATMAP_DEFAULT_LEVEL_STYLES
        : levelStylesFromColors(paletteColors(values.palette)),
    [values.palette]
  );
  return (
    <HeatmapInteractionProvider key={replay}>
      <HeatmapInteractionBoundary>
        <div className="flex w-full flex-col items-stretch gap-3">
          <HeatmapChart
            animationDuration={values.animationDuration}
            className="w-full"
            data={data}
            gap={values.heatmapGap}
            layout="fluid"
            levelStyles={levelStyles}
            weekStartDay={
              Number(values.heatmapWeekStartDay) as HeatmapWeekStartDay
            }
          >
            <HeatmapCells
              cornerRadius={values.heatmapCornerRadius}
              inactiveOpacity={values.heatmapCellsInactiveOpacity}
              inactiveScale={values.heatmapCellsInactiveScale}
            />
            {separator(values)}
            <HeatmapXAxis />
            <HeatmapYAxis
              labelFormat={values.heatmapYAxisLabelFormat as "full" | "initial"}
              tickFilter={
                values.heatmapYAxisTickFilter as "odd" | "even" | "all"
              }
            />
            {values.showTooltip ? <HeatmapTooltip /> : null}
          </HeatmapChart>
          {values.showLegend ? (
            <HeatmapLegend
              cornerRadius={values.heatmapCornerRadius}
              inactiveOpacity={values.heatmapCellsInactiveOpacity}
              inactiveScale={values.heatmapCellsInactiveScale}
              levelStyles={levelStyles}
              variant={values.heatmapLegendVariant as "swatches" | "gradient"}
            />
          ) : null}
        </div>
      </HeatmapInteractionBoundary>
    </HeatmapInteractionProvider>
  );
}

function heatmapSnippet(values: Values) {
  const custom = values.palette !== "scale";
  const levels = custom
    ? `levelStyles={levelStylesFromColors([\n${paletteColors(values.palette)
        .map((c) => `  "${c}",`)
        .join("\n")}\n])}`
    : null;
  let sep: string | null = null;
  if (values.heatmapSeparatorGroupBy === "quarter") {
    sep = jsx("HeatmapSeparator", [
      'groupBy="quarter"',
      prop("showLabels", values.heatmapSeparatorShowLabels, false),
    ]);
  } else if (values.heatmapSeparatorGroupBy === "every") {
    sep = jsx("HeatmapSeparator", [
      prop("every", values.heatmapSeparatorEvery),
    ]);
  }
  const inactive = [
    prop("inactiveOpacity", values.heatmapCellsInactiveOpacity, 0.3),
    prop("inactiveScale", values.heatmapCellsInactiveScale, 1),
  ];
  const chart = jsx(
    "HeatmapChart",
    [
      "data={data}",
      prop("gap", values.heatmapGap, 2),
      prop("weekStartDay", Number(values.heatmapWeekStartDay), 0),
      prop("animationDuration", values.animationDuration, 1100),
      levels,
    ],
    [
      jsx("HeatmapCells", [
        prop("cornerRadius", values.heatmapCornerRadius, 2),
        ...inactive,
      ]),
      sep,
      "<HeatmapXAxis />",
      jsx("HeatmapYAxis", [
        prop("tickFilter", values.heatmapYAxisTickFilter, "odd"),
        prop("labelFormat", values.heatmapYAxisLabelFormat, "full"),
      ]),
      values.showTooltip && "<HeatmapTooltip />",
    ]
  );
  const legend =
    values.showLegend &&
    jsx("HeatmapLegend", [
      prop("variant", values.heatmapLegendVariant, "swatches"),
      prop("cornerRadius", values.heatmapCornerRadius, 2),
      ...inactive,
      levels,
    ]);
  return snippet(
    [
      "HeatmapCells",
      "HeatmapChart",
      "HeatmapInteractionBoundary",
      "HeatmapInteractionProvider",
      values.showLegend && "HeatmapLegend",
      sep && "HeatmapSeparator",
      values.showTooltip && "HeatmapTooltip",
      "HeatmapXAxis",
      "HeatmapYAxis",
      custom && "levelStylesFromColors",
    ],
    jsx(
      "HeatmapInteractionProvider",
      [],
      [jsx("HeatmapInteractionBoundary", [], [chart, legend])]
    )
  );
}

export function HeatmapChartCustomizeControls({
  controls,
}: {
  controls: CustomizeControl[];
}) {
  return (
    <CustomizePanel
      code={heatmapSnippet}
      controls={[PALETTE_CONTROL, ...controls]}
      defaults={DEFAULTS}
    />
  );
}

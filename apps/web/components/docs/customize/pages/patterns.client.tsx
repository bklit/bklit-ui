"use client";

import {
  Area,
  AreaChart,
  ChartTooltip,
  Grid,
  PatternArea,
  PatternPreset,
  type PatternPresetId,
  XAxis,
} from "@bklitui/ui/charts";
import { chartColorControl } from "@/components/docs/customize/color-options";
import { useCustomize } from "@/components/docs/customize/customize-context";
import { CustomizePanel } from "@/components/docs/customize/customize-panel";
import { patternControl } from "@/components/docs/customize/pattern-options";
import { jsx, prop, snippet } from "@/components/docs/customize/snippet";
import type { CustomizeControl } from "@/components/docs/customize/types";

const chartData = [
  { date: new Date(2024, 0, 1), desktop: 186, mobile: 80 },
  { date: new Date(2024, 1, 1), desktop: 305, mobile: 200 },
  { date: new Date(2024, 2, 1), desktop: 237, mobile: 120 },
  { date: new Date(2024, 3, 1), desktop: 173, mobile: 190 },
  { date: new Date(2024, 4, 1), desktop: 209, mobile: 130 },
  { date: new Date(2024, 5, 1), desktop: 264, mobile: 140 },
];

const DEFAULTS = {
  desktopPattern: "diagonal-up",
  desktopColor: "var(--chart-1)",
  mobilePattern: "dots",
  mobileColor: "var(--chart-3)",
  scale: 1,
  strokeWidth: 1,
  opacity: 1,
  tileBackground: false,
  fadeBottom: 0,
};

type Values = typeof DEFAULTS;

/** No Studio layer exposes `PatternPreset` on a series, so these are hand-written. */
const CONTROLS: CustomizeControl[] = [
  patternControl("desktopPattern", "Desktop pattern"),
  chartColorControl("desktopColor", "Desktop colour"),
  patternControl("mobilePattern", "Mobile pattern"),
  chartColorControl("mobileColor", "Mobile colour"),
  {
    type: "slider",
    key: "scale",
    label: "Scale",
    min: 0.5,
    max: 3,
    step: 0.1,
    suffix: "×",
  },
  {
    type: "slider",
    key: "strokeWidth",
    label: "Stroke width",
    min: 0.5,
    max: 3,
    step: 0.25,
    decimals: 2,
  },
  {
    type: "slider",
    key: "opacity",
    label: "Opacity",
    min: 0.1,
    max: 1,
    step: 0.05,
    decimals: 2,
  },
  { type: "toggle", key: "tileBackground", label: "Tile background" },
  {
    type: "slider",
    key: "fadeBottom",
    label: "Fade bottom",
    min: 0,
    max: 100,
    step: 5,
    suffix: "%",
  },
];

const tint = (color: string) =>
  `color-mix(in oklch, ${color} 12%, transparent)`;

function presetOptions(values: Values, color: string) {
  return {
    color,
    scale: values.scale,
    strokeWidth: values.strokeWidth,
    opacity: values.opacity,
    tileBackground: values.tileBackground ? tint(color) : undefined,
  };
}

export function PatternsCustomizePreview() {
  const { values, replay } = useCustomize(DEFAULTS);
  return (
    <div className="w-full">
      <AreaChart data={chartData} key={replay}>
        <PatternPreset
          id="patterns-doc-desktop"
          preset={values.desktopPattern as PatternPresetId}
          {...presetOptions(values, values.desktopColor)}
        />
        <PatternPreset
          id="patterns-doc-mobile"
          preset={values.mobilePattern as PatternPresetId}
          {...presetOptions(values, values.mobileColor)}
        />
        <Grid horizontal />
        <PatternArea
          dataKey="desktop"
          fadeBottom={values.fadeBottom}
          fill="url(#patterns-doc-desktop)"
        />
        <Area
          dataKey="desktop"
          fill={values.desktopColor}
          fillOpacity={0}
          strokeWidth={2}
        />
        <PatternArea
          dataKey="mobile"
          fadeBottom={values.fadeBottom}
          fill="url(#patterns-doc-mobile)"
        />
        <Area
          dataKey="mobile"
          fill={values.mobileColor}
          fillOpacity={0}
          strokeWidth={2}
        />
        <XAxis />
        <ChartTooltip />
      </AreaChart>
    </div>
  );
}

function patternsSnippet(values: Values) {
  const preset = (id: string, pattern: string, color: string) =>
    jsx("PatternPreset", [
      prop("id", id),
      prop("preset", pattern, "diagonal-up"),
      prop("color", color),
      prop("scale", values.scale, 1),
      prop("strokeWidth", values.strokeWidth, 1),
      prop("opacity", values.opacity, 1),
      values.tileBackground ? prop("tileBackground", tint(color)) : null,
    ]);
  const series = (key: string, color: string) => [
    jsx("PatternArea", [
      prop("dataKey", key),
      `fill="url(#${key})"`,
      prop("fadeBottom", values.fadeBottom, 0),
    ]),
    jsx("Area", [
      prop("dataKey", key),
      prop("fill", color),
      "fillOpacity={0}",
      "strokeWidth={2}",
    ]),
  ];
  return snippet(
    [
      "AreaChart",
      "PatternPreset",
      "Grid",
      "PatternArea",
      "Area",
      "XAxis",
      "ChartTooltip",
    ],
    jsx(
      "AreaChart",
      ["data={data}"],
      [
        preset("desktop", values.desktopPattern, values.desktopColor),
        preset("mobile", values.mobilePattern, values.mobileColor),
        "<Grid horizontal />",
        ...series("desktop", values.desktopColor),
        ...series("mobile", values.mobileColor),
        "<XAxis />",
        "<ChartTooltip />",
      ]
    )
  );
}

export function PatternsCustomize() {
  return (
    <CustomizePanel
      code={patternsSnippet}
      controls={CONTROLS}
      defaults={DEFAULTS}
    />
  );
}

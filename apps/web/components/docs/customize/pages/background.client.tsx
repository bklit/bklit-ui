"use client";

import {
  Background,
  ChartTooltip,
  Line,
  LineChart,
  type PatternPresetId,
  XAxis,
} from "@bklitui/ui/charts";
import { useCustomize } from "@/components/docs/customize/customize-context";
import { CustomizePanel } from "@/components/docs/customize/customize-panel";
import { jsx, prop, snippet } from "@/components/docs/customize/snippet";
import type { CustomizeControl } from "@/components/docs/customize/types";

const DAY = 24 * 60 * 60 * 1000;
const chartData = [1200, 1450, 1380, 1620, 1850, 1750, 2100, 2320].map(
  (value, i) => ({ date: new Date(Date.now() - (29 - i * 4) * DAY), value })
);

const DEFAULTS = {
  backgroundPattern: "diagonal-up",
  backgroundPatternColor: "var(--chart-grid)",
  backgroundPatternScale: 1,
  backgroundPatternStrokeWidth: 1,
  backgroundPatternOpacity: 1,
  backgroundPatternTileBackground: "none",
  backgroundFadeHorizontal: true,
  backgroundFadeHorizontalLength: 10,
  backgroundFadeVertical: true,
  backgroundFadeVerticalLength: 10,
};

type Values = typeof DEFAULTS;

function backgroundProps(values: Values) {
  return {
    pattern: values.backgroundPattern as PatternPresetId,
    color: values.backgroundPatternColor,
    scale: values.backgroundPatternScale,
    strokeWidth: values.backgroundPatternStrokeWidth,
    opacity: values.backgroundPatternOpacity,
    tileBackground:
      values.backgroundPatternTileBackground === "none"
        ? undefined
        : values.backgroundPatternTileBackground,
    fadeHorizontal: values.backgroundFadeHorizontal,
    fadeHorizontalLength: values.backgroundFadeHorizontalLength,
    fadeVertical: values.backgroundFadeVertical,
    fadeVerticalLength: values.backgroundFadeVerticalLength,
  };
}

export function BackgroundCustomizePreview() {
  const { values, replay } = useCustomize(DEFAULTS);
  return (
    <div className="w-full">
      <LineChart data={chartData} key={replay}>
        <Background {...backgroundProps(values)} />
        <Line dataKey="value" />
        <XAxis />
        <ChartTooltip />
      </LineChart>
    </div>
  );
}

function backgroundSnippet(values: Values) {
  const p = backgroundProps(values);
  const background = jsx("Background", [
    prop("pattern", p.pattern, "diagonal-up"),
    prop("color", p.color, "var(--chart-grid)"),
    prop("scale", p.scale, 1),
    prop("strokeWidth", p.strokeWidth, 1),
    prop("opacity", p.opacity, 1),
    prop("tileBackground", p.tileBackground),
    prop("fadeHorizontal", p.fadeHorizontal, true),
    p.fadeHorizontal
      ? prop("fadeHorizontalLength", p.fadeHorizontalLength, 10)
      : null,
    prop("fadeVertical", p.fadeVertical, true),
    p.fadeVertical
      ? prop("fadeVerticalLength", p.fadeVerticalLength, 10)
      : null,
  ]);
  return snippet(
    ["LineChart", "Background", "Line", "XAxis", "ChartTooltip"],
    jsx(
      "LineChart",
      ["data={data}"],
      [background, '<Line dataKey="value" />', "<XAxis />", "<ChartTooltip />"]
    )
  );
}

export function BackgroundCustomizeControls({
  controls,
}: {
  controls: CustomizeControl[];
}) {
  return (
    <CustomizePanel
      code={backgroundSnippet}
      controls={controls}
      defaults={DEFAULTS}
    />
  );
}

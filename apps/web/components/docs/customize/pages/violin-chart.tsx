import { chartColorControl } from "@/components/docs/customize/color-options";
import { PATTERN_OPTIONS } from "@/components/docs/customize/pattern-options";
import {
  type CustomizePick,
  studioControls,
} from "@/components/docs/customize/studio-controls";
import { ViolinChartCustomizeControls } from "./violin-chart.client";

// biome-ignore lint/performance/noBarrelFile: MDX imports the preview and panel from one place
export { ViolinChartCustomizePreview } from "./violin-chart.client";

/** A box plot has no shape to read a density from. */
const AS_VIOLIN = [{ key: "violinForm", equals: "violin" }];
const WITH_BOX = [{ key: "violinShowBox", truthy: true }];
const WITH_POINTS = [{ key: "violinShowPoints", truthy: true }];

/** Every prop, in the order you'd reach for it. */
const GROUPS: Record<string, CustomizePick[]> = {
  "Data and layout": [
    "violinDataset",
    { studio: "violinLayout", label: "Variant" },
    { studio: "barOrientation", componentId: "violin.chart" },
    { studio: "violinForm", as: "segmented" },
    { type: "toggle", key: "violinShowBox", label: "Box plot inside" },
    { type: "toggle", key: "violinShowPoints", label: "Every sample" },
    "violinGap",
    "violinGroupGap",
    "violinFitAxis",
    "violinMirror",
    { type: "toggle", key: "violinShowGrid", label: "Grid" },
  ],
  Shape: [
    chartColorControl("violinFill", "Fill"),
    {
      ...chartColorControl("violinCompareFill", "Compared fill"),
      visibleWhen: [{ key: "violinLayout", equals: ["split", "grouped"] }],
    },
    "violinRowColors",
    "violinFillOpacity",
    {
      type: "select",
      key: "violinPattern",
      label: "Pattern",
      options: [{ value: "none", label: "None" }, ...PATTERN_OPTIONS],
    },
    "violinStroke",
    "violinStrokeWidth",
    "violinQuartiles",
    "violinMedianDot",
    "violinMarkColor",
    "violinSparseDots",
  ],
  Density: [
    "violinAdjust",
    "violinBandwidth",
    "violinKernel",
    "violinCut",
    "violinScale",
    "violinBounded",
    "violinMinSamples",
    "violinResolution",
  ],
  Box: [
    { studio: "violinBoxFill", visibleWhen: WITH_BOX },
    { studio: "violinBoxWidth", visibleWhen: WITH_BOX },
    { studio: "violinBoxMedian", as: "segmented", visibleWhen: WITH_BOX },
    { studio: "violinWhisker", as: "segmented", visibleWhen: WITH_BOX },
    { studio: "violinWhiskerColor", visibleWhen: WITH_BOX },
    { studio: "violinBoxOutlined", visibleWhen: WITH_BOX },
    { studio: "violinBoxOutliers", visibleWhen: WITH_BOX },
  ],
  Points: [
    { studio: "violinPointStyle", as: "segmented", visibleWhen: WITH_POINTS },
    { studio: "violinPointColor", visibleWhen: WITH_POINTS },
    {
      studio: "violinPointRadius",
      visibleWhen: [
        ...WITH_POINTS,
        { key: "violinPointStyle", equals: "points" },
      ],
    },
    { studio: "violinPointOpacity", visibleWhen: WITH_POINTS },
  ],
  Tooltip: [
    { studio: "violinCrosshair", visibleWhen: AS_VIOLIN },
    "violinCategoryPill",
    "violinStats",
    "violinFadedOpacity",
  ],
  Motion: [
    "violinAnimationType",
    {
      type: "slider",
      key: "animationDuration",
      label: "Entrance duration",
      min: 200,
      max: 3000,
      step: 50,
      suffix: "ms",
    },
    "violinMorph",
    "violinAnimate",
  ],
};

export function ViolinChartCustomize() {
  const picks = Object.entries(GROUPS).flatMap(([group, controls]) =>
    controls.map((pick) =>
      typeof pick === "string" ? { studio: pick, group } : { ...pick, group }
    )
  );
  return (
    <ViolinChartCustomizeControls
      controls={studioControls("violin-chart", picks as CustomizePick[])}
    />
  );
}

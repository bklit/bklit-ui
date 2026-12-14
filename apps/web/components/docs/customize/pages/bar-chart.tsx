import { chartColorControl } from "@/components/docs/customize/color-options";
import { studioControls } from "@/components/docs/customize/studio-controls";
import { BarChartCustomizeControls } from "./bar-chart.client";

// biome-ignore lint/performance/noBarrelFile: MDX imports the preview and panel from one place
export { BarChartCustomizePreview } from "./bar-chart.client";

const CLASSIC = [{ key: "barVariant", equals: "classic" }];

export function BarChartCustomize() {
  return (
    <BarChartCustomizeControls
      controls={studioControls("bar-chart", [
        {
          studio: "barVariant",
          componentId: "chart",
          as: "segmented",
          options: [
            { value: "classic", label: "Classic" },
            { value: "squares", label: "Squares" },
            { value: "lollipop", label: "Lollipop" },
          ],
        },
        chartColorControl("fill", "Colour"),
        {
          studio: "barOrientation",
          componentId: "chart",
          visibleWhen: CLASSIC,
        },
        {
          studio: "barSeriesMode",
          componentId: "chart",
          as: "segmented",
          visibleWhen: CLASSIC,
        },
        {
          studio: "barLineCap",
          componentId: "chart",
          visibleWhen: CLASSIC,
        },
        {
          studio: "barSquareGap",
          componentId: "chart",
          visibleWhen: [{ key: "barVariant", equals: "squares" }],
        },
        {
          studio: "barLollipopRadius",
          componentId: "chart",
          visibleWhen: [{ key: "barVariant", equals: "lollipop" }],
        },
        {
          studio: "barLollipopDashed",
          componentId: "chart",
          visibleWhen: [{ key: "barVariant", equals: "lollipop" }],
        },
        { studio: "barGap", componentId: "chart" },
        {
          studio: "barFadedOpacity",
          componentId: "chart",
          label: "Faded opacity",
        },
        {
          studio: "barShowValue",
          componentId: "chart",
          visibleWhen: CLASSIC,
        },
        { studio: "gridHorizontal", label: "Grid" },
        { studio: "barShowCrosshair", label: "Crosshair" },
        { studio: "showTooltipDatePill", label: "X-axis pill" },
        {
          type: "toggle",
          key: "yDomainTween",
          label: "Smooth data updates",
        },
        {
          type: "slider",
          key: "yDomainTweenDuration",
          label: "Update duration",
          min: 100,
          max: 1500,
          step: 50,
          suffix: "ms",
          visibleWhen: [{ key: "yDomainTween", truthy: true }],
        },
        {
          type: "slider",
          key: "animationDuration",
          label: "Duration",
          min: 200,
          max: 3000,
          step: 50,
          suffix: "ms",
        },
      ])}
    />
  );
}

import { studioControls } from "@/components/docs/customize/studio-controls";
import { WaterfallChartCustomizeControls } from "./waterfall-chart.client";

// biome-ignore lint/performance/noBarrelFile: MDX imports the preview and panel from one place
export { WaterfallChartCustomizePreview } from "./waterfall-chart.client";

export function WaterfallChartCustomize() {
  return (
    <WaterfallChartCustomizeControls
      controls={studioControls("waterfall-chart", [
        "waterfallIncreaseColor",
        "waterfallDecreaseColor",
        "waterfallTotalColor",
        {
          type: "slider",
          key: "barRadius",
          label: "Corner radius",
          min: 0,
          max: 12,
          step: 1,
          suffix: "px",
        },
        { studio: "barGap", componentId: "chart" },
        { studio: "barShowValue", label: "Value labels" },
        {
          studio: "barValueLabelPosition",
          label: "Label position",
          as: "segmented",
          visibleWhen: [{ key: "barShowValue", truthy: true }],
        },
        { studio: "gridHorizontal", label: "Grid" },
        { type: "toggle", key: "showYAxis", label: "Y axis" },
        { studio: "showTooltipDatePill", label: "X-axis pill" },
        { studio: "barShowCrosshair", label: "Crosshair" },
        { studio: "showTooltipDots", label: "Hover dots" },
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

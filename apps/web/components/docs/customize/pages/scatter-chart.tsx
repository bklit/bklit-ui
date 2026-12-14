import { chartColorControl } from "@/components/docs/customize/color-options";
import { studioControls } from "@/components/docs/customize/studio-controls";
import { ScatterChartCustomizeControls } from "./scatter-chart.client";

// biome-ignore lint/performance/noBarrelFile: MDX imports the preview and panel from one place
export { ScatterChartCustomizePreview } from "./scatter-chart.client";

export function ScatterChartCustomize() {
  return (
    <ScatterChartCustomizeControls
      controls={studioControls("scatter-chart", [
        chartColorControl("fill", "Colour"),
        { studio: "scatterRadius", componentId: "chart" },
        { studio: "scatterSecondSeries", componentId: "chart" },
        { studio: "scatterShowRings", componentId: "chart" },
        { studio: "scatterRingGap", componentId: "chart" },
        { studio: "scatterRingWidth", componentId: "chart" },
        { studio: "scatterFadeOnHover", componentId: "chart" },
        {
          studio: "scatterInactiveMode",
          componentId: "chart",
          as: "segmented",
        },
        { studio: "scatterInactiveOpacity", componentId: "chart" },
        { studio: "scatterShowActiveHighlight", componentId: "chart" },
        { studio: "scatterJitter", componentId: "chart" },
        { studio: "scatterJitterX", componentId: "chart" },
        { studio: "gridHorizontal", label: "Horizontal grid" },
        { studio: "gridVertical", label: "Vertical grid" },
        { studio: "showTooltipDatePill", label: "X-axis pill" },
        { studio: "showCrosshair", label: "Crosshair" },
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

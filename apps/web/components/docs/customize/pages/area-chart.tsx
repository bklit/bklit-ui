import { chartColorControl } from "@/components/docs/customize/color-options";
import { studioControls } from "@/components/docs/customize/studio-controls";
import { AreaChartCustomizeControls } from "./area-chart.client";

// biome-ignore lint/performance/noBarrelFile: MDX imports the preview and panel from one place
export { AreaChartCustomizePreview } from "./area-chart.client";

export function AreaChartCustomize() {
  return (
    <AreaChartCustomizeControls
      controls={studioControls("area-chart", [
        chartColorControl("fill", "Colour"),
        { studio: "fillOpacity", componentId: "chart" },
        { studio: "curve", componentId: "chart", as: "select" },
        { studio: "strokeWidth", componentId: "chart" },
        { studio: "showLine", componentId: "chart" },
        { studio: "fadeLeft", componentId: "chart" },
        { studio: "fadeRight", componentId: "chart" },
        { studio: "areaStacked", componentId: "chart" },
        {
          studio: "seriesShowMarkers",
          componentId: "chart",
          label: "Point markers",
        },
        { studio: "gridHorizontal", label: "Horizontal grid" },
        { studio: "gridVertical", label: "Vertical grid" },
        { studio: "showTooltipDatePill", label: "X-axis pill" },
        {
          studio: "tooltipDatePillVariant",
          as: "segmented",
          visibleWhen: [{ key: "showTooltipDatePill", truthy: true }],
        },
        { studio: "showCrosshair", label: "Crosshair" },
        { studio: "showTooltipDots", label: "Hover dots" },
        {
          studio: "tooltipDotVariant",
          label: "Dot style",
          visibleWhen: [{ key: "showTooltipDots", truthy: true }],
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

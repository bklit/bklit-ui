import { chartColorControl } from "@/components/docs/customize/color-options";
import { studioControls } from "@/components/docs/customize/studio-controls";
import { LineChartCustomizeControls } from "./line-chart.client";

// biome-ignore lint/performance/noBarrelFile: MDX imports the preview and panel from one place
export { LineChartCustomizePreview } from "./line-chart.client";

export function LineChartCustomize() {
  return (
    <LineChartCustomizeControls
      controls={studioControls("line-chart", [
        chartColorControl("stroke", "Colour"),
        { studio: "curve", as: "select" },
        "strokeWidth",
        "fadeEdges",
        { studio: "lineStrokeDash", as: "segmented" },
        { studio: "gridHorizontal", label: "Horizontal grid" },
        { studio: "gridVertical", label: "Vertical grid" },
        { studio: "showHighlight", componentId: "chart" },
        { studio: "seriesShowMarkers", label: "Point markers" },
        { type: "toggle", key: "showMarkers", label: "Event markers" },
        { type: "toggle", key: "showTooltip", label: "Tooltip" },
        {
          studio: "showTooltipDatePill",
          label: "X-axis pill",
          visibleWhen: [{ key: "showTooltip", truthy: true }],
        },
        {
          studio: "tooltipDatePillVariant",
          as: "segmented",
          visibleWhen: [
            { key: "showTooltip", truthy: true },
            { key: "showTooltipDatePill", truthy: true },
          ],
        },
        {
          studio: "showTooltipDots",
          label: "Hover dots",
          visibleWhen: [{ key: "showTooltip", truthy: true }],
        },
        {
          studio: "tooltipDotVariant",
          label: "Dot style",
          visibleWhen: [
            { key: "showTooltip", truthy: true },
            { key: "showTooltipDots", truthy: true },
          ],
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

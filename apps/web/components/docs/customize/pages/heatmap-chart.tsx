import { studioControls } from "@/components/docs/customize/studio-controls";
import { HeatmapChartCustomizeControls } from "./heatmap-chart.client";

// biome-ignore lint/performance/noBarrelFile: MDX imports the preview and panel from one place
export { HeatmapChartCustomizePreview } from "./heatmap-chart.client";

export function HeatmapChartCustomize() {
  return (
    <HeatmapChartCustomizeControls
      controls={studioControls("heatmap-chart", [
        { studio: "heatmapGap", label: "Cell gap" },
        { studio: "heatmapCornerRadius", label: "Cell radius" },
        "heatmapWeekStartDay",
        {
          studio: "heatmapYAxisTickFilter",
          label: "Day labels",
          as: "segmented",
          options: [
            { value: "odd", label: "Odd" },
            { value: "even", label: "Even" },
            { value: "all", label: "All" },
          ],
        },
        {
          studio: "heatmapYAxisLabelFormat",
          label: "Day format",
          as: "segmented",
        },
        { studio: "heatmapSeparatorGroupBy", label: "Separators" },
        "heatmapSeparatorEvery",
        "heatmapSeparatorShowLabels",
        { studio: "heatmapCellsInactiveOpacity", label: "Hover dim" },
        { studio: "heatmapCellsInactiveScale", label: "Hover shrink" },
        { studio: "showLegend", label: "Legend" },
        {
          studio: "heatmapLegendVariant",
          label: "Legend style",
          as: "segmented",
          visibleWhen: [{ key: "showLegend", truthy: true }],
        },
        { type: "toggle", key: "showTooltip", label: "Tooltip" },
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

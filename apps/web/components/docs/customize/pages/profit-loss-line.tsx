import { studioControls } from "@/components/docs/customize/studio-controls";
import { ProfitLossLineCustomizeControls } from "./profit-loss-line.client";

// biome-ignore lint/performance/noBarrelFile: MDX imports the preview and panel from one place
export { ProfitLossLineCustomizePreview } from "./profit-loss-line.client";

const ZERO_LINE_COLORS = [
  { value: "var(--foreground)", label: "Foreground" },
  { value: "var(--color-muted-foreground)", label: "Muted" },
  { value: "var(--chart-grid)", label: "Grid" },
  { value: "var(--chart-crosshair)", label: "Crosshair" },
].map((option) => ({ ...option, colors: [option.value] }));

export function ProfitLossLineCustomize() {
  return (
    <ProfitLossLineCustomizeControls
      controls={studioControls("profit-loss-line", [
        { studio: "curve", componentId: "line.profit-loss", as: "select" },
        { studio: "strokeWidth", componentId: "line.profit-loss" },
        { studio: "fadeEdges", componentId: "line.profit-loss" },
        {
          studio: "showZeroLine",
          componentId: "line.grid",
          label: "Zero line",
        },
        {
          studio: "zeroLineStroke",
          componentId: "line.grid",
          label: "Zero line colour",
          as: "color",
          options: ZERO_LINE_COLORS,
          visibleWhen: [{ key: "showZeroLine", truthy: true }],
        },
        {
          studio: "zeroLineStyle",
          componentId: "line.grid",
          label: "Zero line style",
          as: "segmented",
          visibleWhen: [{ key: "showZeroLine", truthy: true }],
        },
        { studio: "gridHorizontal", label: "Horizontal grid" },
        { studio: "gridVertical", label: "Vertical grid" },
        {
          studio: "showTooltipDatePill",
          componentId: "line.tooltip",
          label: "X-axis pill",
        },
        {
          studio: "showTooltipDots",
          componentId: "line.tooltip",
          label: "Hover dot",
        },
        {
          studio: "showCrosshair",
          componentId: "line.tooltip",
          label: "Crosshair",
        },
        {
          studio: "crosshairFollowsValue",
          componentId: "line.tooltip",
          label: "Crosshair follows value",
          visibleWhen: [{ key: "showCrosshair", truthy: true }],
        },
        { type: "toggle", key: "showLegend", label: "Legend" },
        { type: "toggle", key: "animate", label: "Smooth data updates" },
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

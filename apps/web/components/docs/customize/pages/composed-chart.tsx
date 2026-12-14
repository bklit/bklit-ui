import { chartColorControl } from "@/components/docs/customize/color-options";
import { studioControls } from "@/components/docs/customize/studio-controls";
import { ComposedChartCustomizeControls } from "./composed-chart.client";

// biome-ignore lint/performance/noBarrelFile: MDX imports the preview and panel from one place
export { ComposedChartCustomizePreview } from "./composed-chart.client";

const bandOn = [{ key: "showBand", truthy: true }];
const barsOn = [{ key: "showBars", truthy: true }];

export function ComposedChartCustomize() {
  return (
    <ComposedChartCustomizeControls
      controls={studioControls("composed-chart", [
        chartColorControl("stroke", "Trend colour"),
        { studio: "curve", componentId: "chart", as: "select" },
        { studio: "strokeWidth", componentId: "chart", label: "Trend width" },
        { studio: "fadeEdges", componentId: "chart", as: "segmented" },
        { type: "toggle", key: "showBand", label: "Expected band" },
        {
          type: "segmented",
          key: "bandFillType",
          label: "Band fill",
          options: [
            { value: "solid", label: "Solid" },
            { value: "gradient", label: "Gradient" },
            { value: "pattern", label: "Pattern" },
          ],
          visibleWhen: bandOn,
        },
        {
          studio: "fillOpacity",
          componentId: "chart",
          label: "Band opacity",
          visibleWhen: bandOn,
        },
        { type: "toggle", key: "showPoints", label: "Revenue points" },
        { type: "toggle", key: "showBars", label: "Order bars" },
        {
          studio: "composedBarRadius",
          componentId: "chart",
          label: "Bar radius",
          visibleWhen: barsOn,
        },
        { studio: "gridHorizontal", label: "Horizontal grid" },
        { studio: "gridVertical", label: "Vertical grid" },
        { studio: "showTooltipDatePill", label: "X-axis pill" },
        { studio: "showCrosshair", label: "Crosshair" },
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

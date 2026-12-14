import { studioControls } from "@/components/docs/customize/studio-controls";
import { PieChartCustomizeControls } from "./pie-chart.client";

// biome-ignore lint/performance/noBarrelFile: MDX imports the preview and panel from one place
export { PieChartCustomizePreview } from "./pie-chart.client";

export function PieChartCustomize() {
  return (
    <PieChartCustomizeControls
      controls={studioControls("pie-chart", [
        { studio: "pieStyle", as: "segmented", componentId: "pie.chart" },
        { studio: "pieTickCount", componentId: "pie.chart" },
        { studio: "pieTickWidth", componentId: "pie.chart" },
        {
          studio: "pieTickHoverEffect",
          as: "segmented",
          label: "Tick hover",
          componentId: "pie.chart",
        },
        {
          studio: "innerRadius",
          label: "Inner radius",
          componentId: "pie.chart",
        },
        { studio: "padAngle", componentId: "pie.chart" },
        {
          studio: "pieCornerRadius",
          label: "Corner radius",
          componentId: "pie.chart",
        },
        {
          type: "segmented",
          key: "pieHoverEffect",
          label: "Hover effect",
          options: [
            { value: "translate", label: "Translate" },
            { value: "grow", label: "Grow" },
            { value: "none", label: "None" },
          ],
          visibleWhen: [{ key: "pieStyle", equals: "slices" }],
        },
        {
          studio: "pieHoverOffset",
          label: "Hover offset",
          componentId: "pie.chart",
        },
        {
          studio: "pieStartAngleDeg",
          label: "Start angle",
          componentId: "pie.chart",
        },
        {
          studio: "pieEndAngleDeg",
          label: "End angle",
          componentId: "pie.chart",
        },
        {
          type: "toggle",
          key: "showCenter",
          label: "Center label",
          visibleWhen: [{ key: "innerRadius", truthy: true }],
        },
        {
          type: "segmented",
          key: "centerValueDisplay",
          label: "Center value",
          options: [
            { value: "value", label: "Value" },
            { value: "percent", label: "Percent" },
          ],
          visibleWhen: [
            { key: "innerRadius", truthy: true },
            { key: "showCenter", truthy: true },
          ],
        },
        { studio: "showLegend", label: "Legend", componentId: "pie.legend" },
        {
          studio: "legendShowMarker",
          label: "Legend markers",
          componentId: "pie.legend",
          visibleWhen: [{ key: "showLegend", truthy: true }],
        },
        {
          studio: "legendShowValue",
          label: "Legend values",
          componentId: "pie.legend",
          visibleWhen: [{ key: "showLegend", truthy: true }],
        },
      ])}
    />
  );
}

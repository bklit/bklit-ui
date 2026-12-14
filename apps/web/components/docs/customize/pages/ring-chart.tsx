import { studioControls } from "@/components/docs/customize/studio-controls";
import { RingChartCustomizeControls } from "./ring-chart.client";

// biome-ignore lint/performance/noBarrelFile: MDX imports the preview and panel from one place
export { RingChartCustomizePreview } from "./ring-chart.client";

export function RingChartCustomize() {
  return (
    <RingChartCustomizeControls
      controls={studioControls("ring-chart", [
        {
          studio: "ringStrokeWidth",
          label: "Ring width",
          componentId: "ring.chart",
        },
        { studio: "ringGap", label: "Ring gap", componentId: "ring.chart" },
        {
          studio: "ringBaseInnerRadius",
          label: "Inner radius",
          componentId: "ring.chart",
        },
        {
          type: "segmented",
          key: "arc",
          label: "Arc",
          options: [
            { value: "full", label: "Full" },
            { value: "gauge", label: "Gauge" },
            { value: "half", label: "Half" },
          ],
        },
        {
          studio: "ringLineCap",
          as: "segmented",
          componentId: "ring.layer.0",
        },
        { studio: "ringShowGlow", componentId: "ring.layer.0" },
        { type: "toggle", key: "showCenter", label: "Center label" },
        { type: "toggle", key: "showGrid", label: "Grid" },
        {
          studio: "ringGridShowSpokes",
          label: "Grid spokes",
          visibleWhen: [{ key: "showGrid", truthy: true }],
        },
        {
          studio: "ringGridShowLabels",
          label: "Grid labels",
          visibleWhen: [{ key: "showGrid", truthy: true }],
        },
        {
          studio: "ringGridStrokeOpacity",
          label: "Grid opacity",
          visibleWhen: [{ key: "showGrid", truthy: true }],
        },
        { studio: "showLegend", label: "Legend", componentId: "ring.legend" },
        {
          studio: "legendShowMarker",
          label: "Legend markers",
          componentId: "ring.legend",
          visibleWhen: [{ key: "showLegend", truthy: true }],
        },
        {
          studio: "legendShowValue",
          label: "Legend values",
          componentId: "ring.legend",
          visibleWhen: [{ key: "showLegend", truthy: true }],
        },
        {
          studio: "legendShowProgress",
          label: "Legend progress",
          componentId: "ring.legend",
          visibleWhen: [{ key: "showLegend", truthy: true }],
        },
      ])}
    />
  );
}

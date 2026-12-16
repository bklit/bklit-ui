import { studioControls } from "@/components/docs/customize/studio-controls";
import { RadarChartCustomizeControls } from "./radar-chart.client";

// biome-ignore lint/performance/noBarrelFile: MDX imports the preview and panel from one place
export { RadarChartCustomizePreview } from "./radar-chart.client";

const legendVisible = [{ key: "showLegend", truthy: true }];

export function RadarChartCustomize() {
  return (
    <RadarChartCustomizeControls
      controls={studioControls("radar-chart", [
        { studio: "radarLevels", componentId: "radar.chart" },
        { studio: "radarMargin", componentId: "radar.chart" },
        { studio: "showRadarGrid", label: "Grid labels" },
        { studio: "radarGridStrokeOpacity", label: "Grid opacity" },
        { studio: "radarAxisStrokeOpacity", label: "Axis opacity" },
        { studio: "radarLabelFontSize", label: "Label size" },
        { studio: "radarLabelOffset", label: "Label offset" },
        { studio: "radarLabelsInteractive", label: "Label hover" },
        { studio: "radarShowPoints", componentId: "radar.area.0" },
        { studio: "radarShowStroke", componentId: "radar.area.0" },
        { studio: "radarShowGlow", componentId: "radar.area.0" },
        {
          type: "slider",
          key: "enterDurationMs",
          label: "Duration",
          min: 200,
          max: 3000,
          step: 50,
          suffix: "ms",
        },
        {
          type: "slider",
          key: "hoverChangeDelayMs",
          label: "Hover change delay",
          min: 0,
          max: 1000,
          step: 50,
          suffix: "ms",
        },
        {
          type: "toggle",
          key: "lockOnPointClick",
          label: "Lock on point click",
        },
        { studio: "showLegend", label: "Legend", componentId: "radar.legend" },
        {
          studio: "legendShowMarker",
          label: "Legend markers",
          componentId: "radar.legend",
          visibleWhen: legendVisible,
        },
        {
          studio: "legendShowValue",
          label: "Legend values",
          componentId: "radar.legend",
          visibleWhen: legendVisible,
        },
      ])}
    />
  );
}

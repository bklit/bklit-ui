import { chartColorControl } from "@/components/docs/customize/color-options";
import { studioControls } from "@/components/docs/customize/studio-controls";
import { LiveLineChartCustomizeControls } from "./live-line-chart.client";

// biome-ignore lint/performance/noBarrelFile: MDX imports the preview and panel from one place
export { LiveLineChartCustomizePreview } from "./live-line-chart.client";

export function LiveLineChartCustomize() {
  return (
    <LiveLineChartCustomizeControls
      controls={studioControls("live-line-chart", [
        chartColorControl("stroke", "Colour"),
        { studio: "curve", componentId: "live-line.line", as: "select" },
        { studio: "strokeWidth", componentId: "live-line.line" },
        { studio: "liveFill", componentId: "live-line.line" },
        { studio: "livePulse", componentId: "live-line.line" },
        { studio: "liveBadge", componentId: "live-line.line" },
        { studio: "liveExaggerate", componentId: "live-line.line" },
        { studio: "liveInterval", componentId: "live-line.chart" },
        { studio: "liveWindow", componentId: "live-line.chart" },
        { studio: "liveLerpSpeed", componentId: "live-line.chart" },
        { studio: "livePaused", componentId: "live-line.chart" },
        { studio: "gridHorizontal", label: "Horizontal grid" },
        {
          type: "segmented",
          key: "yAxisPosition",
          label: "Y axis",
          options: [
            { value: "left", label: "Left" },
            { value: "right", label: "Right" },
            { value: "none", label: "None" },
          ],
        },
        { type: "toggle", key: "showTooltip", label: "Tooltip" },
      ])}
    />
  );
}

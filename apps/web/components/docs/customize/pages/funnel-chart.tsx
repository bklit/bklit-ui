import { chartColorControl } from "@/components/docs/customize/color-options";
import { studioControls } from "@/components/docs/customize/studio-controls";
import { FunnelChartCustomizeControls } from "./funnel-chart.client";

// biome-ignore lint/performance/noBarrelFile: MDX imports the preview and panel from one place
export { FunnelChartCustomizePreview } from "./funnel-chart.client";

export function FunnelChartCustomize() {
  return (
    <FunnelChartCustomizeControls
      controls={studioControls("funnel-chart", [
        chartColorControl("color", "Colour"),
        { studio: "funnelOrientation", as: "segmented" },
        { studio: "funnelEdges", as: "segmented" },
        "funnelLayers",
        "funnelGap",
        { studio: "funnelShowValues", label: "Values" },
        { studio: "funnelShowPercentage", label: "Percentage" },
        { studio: "funnelShowLabels", label: "Stage labels" },
        { studio: "funnelLabelLayout", label: "Label layout", as: "segmented" },
        {
          studio: "funnelLabelOrientation",
          label: "Label stack",
          as: "segmented",
          visibleWhen: [{ key: "funnelLabelLayout", equals: "grouped" }],
        },
        {
          studio: "funnelLabelAlign",
          label: "Label align",
          as: "segmented",
          visibleWhen: [{ key: "funnelLabelLayout", equals: "grouped" }],
        },
        { studio: "funnelGridBands", label: "Grid bands" },
        { studio: "funnelGridLines", label: "Grid lines" },
        {
          type: "slider",
          key: "staggerDelay",
          label: "Stagger",
          min: 0,
          max: 0.5,
          step: 0.01,
          suffix: "s",
        },
      ])}
    />
  );
}

import { studioControls } from "@/components/docs/customize/studio-controls";
import { SankeyChartCustomizeControls } from "./sankey-chart.client";

// biome-ignore lint/performance/noBarrelFile: MDX imports the preview and panel from one place
export { SankeyChartCustomizePreview } from "./sankey-chart.client";

export function SankeyChartCustomize() {
  return (
    <SankeyChartCustomizeControls
      controls={studioControls("sankey-chart", [
        { studio: "sankeyNodeWidth", label: "Node width" },
        { studio: "sankeyNodePadding", label: "Node padding" },
        { studio: "sankeyNodeCornerRadius", label: "Node corner" },
        { studio: "sankeyNodeShowLabels", label: "Node labels" },
        { studio: "sankeyNodeShowValueLabels", label: "Value labels" },
        {
          studio: "sankeyNodeLabelOrientation",
          label: "Label orientation",
          as: "segmented",
        },
        { studio: "linkOpacity", label: "Link opacity" },
        { studio: "sankeyLinkUseGradient", label: "Link gradient" },
        { studio: "sankeyNodeFadedOpacity", label: "Faded nodes" },
        { studio: "sankeyLinkFadedOpacity", label: "Faded links" },
        { type: "toggle", key: "showTooltip", label: "Tooltip" },
        {
          type: "segmented",
          key: "aspectRatio",
          label: "Aspect ratio",
          options: [
            { value: "16 / 9", label: "16:9" },
            { value: "2 / 1", label: "2:1" },
            { value: "4 / 3", label: "4:3" },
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

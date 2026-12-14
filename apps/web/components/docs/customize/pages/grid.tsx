import { CHART_GUIDE_COLOR_OPTIONS } from "@/components/docs/customize/color-options";
import { studioControls } from "@/components/docs/customize/studio-controls";
import { GridCustomizeControls } from "./grid.client";

// biome-ignore lint/performance/noBarrelFile: MDX imports the preview and panel from one place
export { GridCustomizePreview } from "./grid.client";

export function GridCustomize() {
  return (
    <GridCustomizeControls
      controls={studioControls("line-chart", [
        { studio: "gridHorizontal", label: "Horizontal lines" },
        { studio: "gridVertical", label: "Vertical lines" },
        "gridNumTicksRows",
        "gridNumTicksColumns",
        { studio: "gridStroke", options: CHART_GUIDE_COLOR_OPTIONS },
        "gridStrokeOpacity",
        "gridStrokeWidth",
        {
          type: "segmented",
          key: "gridDash",
          label: "Dash",
          options: [
            { value: "dashed", label: "Dashed" },
            { value: "dotted", label: "Dotted" },
            { value: "solid", label: "Solid" },
          ],
        },
        "gridFadeHorizontal",
        "gridFadeVertical",
        "gridHideHorizontalEdgeLines",
        "gridHideVerticalEdgeLines",
      ])}
    />
  );
}

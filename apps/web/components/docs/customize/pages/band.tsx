import { studioControls } from "@/components/docs/customize/studio-controls";
import { BandCustomizeControls } from "./band.client";

// biome-ignore lint/performance/noBarrelFile: MDX imports the preview and panel from one place
export { BandCustomizePreview } from "./band.client";

export function BandCustomize() {
  return (
    <BandCustomizeControls
      controls={studioControls("line-chart", [
        { studio: "bandFillType", label: "Fill type", as: "segmented" },
        { studio: "bandFill", label: "Colour" },
        { studio: "bandFillOpacity", label: "Fill opacity" },
        { studio: "bandGradientToOpacity", label: "Gradient to" },
        {
          type: "select",
          key: "bandPattern",
          label: "Pattern",
          options: [
            { value: "diagonal-up", label: "Diagonal up" },
            { value: "diagonal-down", label: "Diagonal down" },
            { value: "vertical", label: "Vertical" },
            { value: "horizontal", label: "Horizontal" },
            { value: "grid", label: "Grid" },
            { value: "dots", label: "Dots" },
            { value: "circles", label: "Circles" },
            { value: "checkerboard", label: "Checkerboard" },
          ],
          visibleWhen: [{ key: "bandFillType", equals: "pattern" }],
        },
        { studio: "bandStrokeStyle", label: "Edge style", as: "segmented" },
        { studio: "bandStrokeWidth", label: "Edge width" },
        { studio: "bandStrokeOpacity", label: "Edge opacity" },
        "bandShowUpperStroke",
        "bandShowLowerStroke",
        {
          type: "segmented",
          key: "bandFade",
          label: "Fade edges",
          options: [
            { value: "none", label: "None" },
            { value: "left", label: "Left" },
            { value: "right", label: "Right" },
            { value: "all", label: "All" },
          ],
        },
        "bandShowInTooltip",
      ])}
    />
  );
}

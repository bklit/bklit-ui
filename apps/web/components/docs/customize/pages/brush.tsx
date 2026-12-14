import { studioControls } from "@/components/docs/customize/studio-controls";
import { BrushCustomizeControls } from "./brush.client";

// biome-ignore lint/performance/noBarrelFile: MDX imports the preview and panel from one place
export { BrushCustomizePreview } from "./brush.client";

const PATTERN_ON = [
  { key: "brushSelectionPatternEnabled", truthy: true },
] as const;

/** The selection tint: a chart colour mixed down to 20% (as in the demo). */
const SELECTION_COLORS = [1, 2, 3, 4, 5].map((n) => ({
  value: `color-mix(in oklch, var(--chart-${n}) 20%, transparent)`,
  label: `Chart ${n}`,
  colors: [`var(--chart-${n})`],
}));

export function BrushCustomize() {
  return (
    <BrushCustomizeControls
      controls={studioControls("area-chart", [
        {
          type: "segmented",
          key: "chart",
          label: "Chart",
          options: [
            { value: "area", label: "Area" },
            { value: "line", label: "Line" },
          ],
        },
        { studio: "brushHeight", label: "Strip height", suffix: "px" },
        {
          studio: "brushAreaOpacity",
          label: "Strip fill opacity",
          visibleWhen: [{ key: "chart", equals: "area" }],
        },
        "brushFadeEdges",
        { studio: "brushBlur", suffix: "px" },
        "brushSelectionPatternEnabled",
        {
          type: "select",
          key: "brushSelectionPattern",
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
          visibleWhen: PATTERN_ON,
        },
        {
          type: "color",
          key: "brushSelectionPatternColor",
          label: "Pattern colour",
          options: SELECTION_COLORS,
          visibleWhen: PATTERN_ON,
        },
        {
          studio: "brushSelectionPatternScale",
          label: "Pattern scale",
          visibleWhen: PATTERN_ON,
        },
      ])}
    />
  );
}

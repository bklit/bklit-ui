import { CHART_GUIDE_COLOR_OPTIONS } from "@/components/docs/customize/color-options";
import { patternControl } from "@/components/docs/customize/pattern-options";
import { studioControls } from "@/components/docs/customize/studio-controls";
import { BackgroundCustomizeControls } from "./background.client";

// biome-ignore lint/performance/noBarrelFile: MDX imports the preview and panel from one place
export { BackgroundCustomizePreview } from "./background.client";

const TILE_BACKGROUND_OPTIONS = [
  { value: "none", label: "None", colors: ["transparent"] },
  {
    value: "color-mix(in oklch, var(--chart-grid) 35%, transparent)",
    label: "Grid tint",
    colors: ["color-mix(in oklch, var(--chart-grid) 35%, transparent)"],
  },
  {
    value: "color-mix(in oklch, var(--chart-1) 12%, transparent)",
    label: "Chart 1 tint",
    colors: ["color-mix(in oklch, var(--chart-1) 12%, transparent)"],
  },
  {
    value: "color-mix(in oklch, var(--chart-3) 12%, transparent)",
    label: "Chart 3 tint",
    colors: ["color-mix(in oklch, var(--chart-3) 12%, transparent)"],
  },
];

export function BackgroundCustomize() {
  return (
    <BackgroundCustomizeControls
      controls={studioControls("line-chart", [
        patternControl("backgroundPattern"),
        {
          studio: "backgroundPatternColor",
          options: CHART_GUIDE_COLOR_OPTIONS,
        },
        "backgroundPatternScale",
        "backgroundPatternStrokeWidth",
        "backgroundPatternOpacity",
        {
          studio: "backgroundPatternTileBackground",
          options: TILE_BACKGROUND_OPTIONS,
        },
        "backgroundFadeHorizontal",
        "backgroundFadeHorizontalLength",
        "backgroundFadeVertical",
        "backgroundFadeVerticalLength",
      ])}
    />
  );
}

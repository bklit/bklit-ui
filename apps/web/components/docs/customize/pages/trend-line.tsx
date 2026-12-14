import { studioControls } from "@/components/docs/customize/studio-controls";
import { TrendLineCustomizeControls } from "./trend-line.client";

// biome-ignore lint/performance/noBarrelFile: MDX imports the preview and panel from one place
export { TrendLineCustomizePreview } from "./trend-line.client";

export function TrendLineCustomize() {
  return (
    <TrendLineCustomizeControls
      controls={studioControls("line-chart", [
        {
          studio: "trendLineStrokeStyle",
          label: "Stroke",
          options: [
            { value: "dashed", label: "Dashed" },
            { value: "solid", label: "Solid" },
            { value: "gradient", label: "Gradient" },
          ],
        },
        {
          studio: "trendLineColor",
          label: "Colour",
          visibleWhen: [{ key: "trendLineStrokeStyle", not: "gradient" }],
        },
        {
          type: "segmented",
          key: "trendLineDash",
          label: "Dash",
          options: [
            { value: "6,4", label: "Dashed" },
            { value: "2,4", label: "Dotted" },
            { value: "12,6", label: "Long" },
          ],
          visibleWhen: [{ key: "trendLineStrokeStyle", equals: "dashed" }],
        },
        { studio: "trendLineGradientStart", label: "Gradient start" },
        { studio: "trendLineGradientEnd", label: "Gradient end" },
        "trendLineStrokeWidth",
        "trendLineOpacity",
        { studio: "trendLineFadeEdges", as: "segmented" },
        { studio: "trendLineFadeEdgesLength", suffix: "%" },
      ])}
    />
  );
}

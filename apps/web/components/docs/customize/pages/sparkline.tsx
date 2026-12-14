import { studioControls } from "@/components/docs/customize/studio-controls";
import { SparklineCustomizeControls } from "./sparkline.client";

// biome-ignore lint/performance/noBarrelFile: MDX imports the preview and panel from one place
export { SparklineCustomizePreview } from "./sparkline.client";

export function SparklineCustomize() {
  return (
    <SparklineCustomizeControls
      controls={studioControls("sparkline", [
        "sparklineHeight",
        { studio: "sparklineCurve", label: "Curve (line, area)" },
        { studio: "sparklineStrokeWidth", label: "Stroke width (line, area)" },
        { studio: "sparklineFill", label: "Area fill", as: "segmented" },
        { studio: "sparklineFillOpacity", label: "Area fill opacity" },
        { studio: "sparklineEndDot", label: "Line end dot" },
        "sparklineBarGap",
        "sparklineBarRadius",
        { studio: "sparklineInactiveOpacity", label: "Bar inactive opacity" },
        {
          studio: "sparklineCrosshair",
          label: "Crosshair",
          options: [
            { value: "dashed", label: "Dashed" },
            { value: "solid", label: "Solid" },
            { value: "gradient", label: "Gradient" },
            { value: "none", label: "None" },
          ],
        },
        { type: "toggle", key: "dot", label: "Hover dot" },
        { studio: "sparklineHoverSpring", label: "Hover spring" },
        "sparklineSpringDamping",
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

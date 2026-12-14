import { CHART_GUIDE_COLOR_OPTIONS } from "@/components/docs/customize/color-options";
import { studioControls } from "@/components/docs/customize/studio-controls";
import { TooltipCustomizeControls } from "./tooltip.client";

// biome-ignore lint/performance/noBarrelFile: MDX imports the preview and panel from one place
export { TooltipCustomizePreview } from "./tooltip.client";

const CROSSHAIR_ON = [{ key: "showCrosshair", truthy: true }] as const;

export function TooltipCustomize() {
  return (
    <TooltipCustomizeControls
      controls={studioControls("line-chart", [
        { studio: "showCrosshair", label: "Crosshair" },
        {
          studio: "crosshairColor",
          label: "Crosshair colour",
          options: CHART_GUIDE_COLOR_OPTIONS,
          visibleWhen: CROSSHAIR_ON,
        },
        {
          studio: "crosshairStyle",
          label: "Crosshair style",
          options: [
            { value: "solid", label: "Solid" },
            { value: "dashed", label: "Dashed" },
          ],
          visibleWhen: CROSSHAIR_ON,
        },
        {
          studio: "crosshairFadeEdges",
          label: "Crosshair fade",
          visibleWhen: [
            ...CROSSHAIR_ON,
            { key: "crosshairStyle", not: "dashed" },
          ],
        },
        { studio: "showTooltipDots", label: "Hover dots" },
        {
          studio: "tooltipDotVariant",
          label: "Hover dot style",
          visibleWhen: [{ key: "showTooltipDots", truthy: true }],
        },
        { studio: "showTooltipDatePill", label: "X-axis pill" },
        {
          studio: "tooltipDatePillVariant",
          label: "X-axis pill surface",
          as: "segmented",
        },
        {
          studio: "tooltipDatePillAnimation",
          label: "X-axis pill animation",
          as: "segmented",
        },
        { studio: "tooltipDatePillVelocity", label: "Velocity swell" },
        { type: "toggle", key: "showYAxisPill", label: "Y-axis pill" },
        { studio: "tooltipMatchCrosshair", label: "Panel matches crosshair" },
        { studio: "tooltipDamping", label: "Panel damping" },
      ])}
    />
  );
}

import { chartColorControl } from "@/components/docs/customize/color-options";
import { studioControls } from "@/components/docs/customize/studio-controls";
import { GaugeChartCustomizeControls } from "./gauge-chart.client";

// biome-ignore lint/performance/noBarrelFile: MDX imports the preview and panel from one place
export { GaugeChartCustomizePreview } from "./gauge-chart.client";

const ARC = [{ key: "gaugeLinear", truthy: false }] as const;
const NOTCHES = [{ key: "arcStyle", equals: "notches" }] as const;

export function GaugeChartCustomize() {
  return (
    <GaugeChartCustomizeControls
      controls={studioControls("gauge-chart", [
        "value",
        { studio: "gaugeLinear", label: "Linear track" },
        {
          type: "segmented",
          key: "arcStyle",
          label: "Arc style",
          options: [
            { value: "notches", label: "Notches" },
            { value: "solid", label: "Solid" },
            { value: "none", label: "None" },
          ],
          visibleWhen: ARC,
        },
        {
          ...chartColorControl("activeFill", "Fill colour"),
          disabledWhen: [{ key: "useGradient", truthy: true }],
        },
        { studio: "useGradient", label: "Gradient fill" },
        { studio: "inactiveFillOpacity", label: "Track opacity" },
        { studio: "totalNotches", label: "Notches", visibleWhen: NOTCHES },
        { studio: "spacing", label: "Notch spacing", visibleWhen: NOTCHES },
        {
          studio: "notchLengthPercent",
          label: "Notch depth",
          visibleWhen: [...ARC, ...NOTCHES],
        },
        {
          studio: "notchCornerRadius",
          label: "Notch corner",
          visibleWhen: NOTCHES,
        },
        { studio: "uniformWidth", visibleWhen: NOTCHES },
        { studio: "startAngle", visibleWhen: ARC },
        { studio: "endAngle", visibleWhen: ARC },
        {
          type: "select",
          key: "needle",
          label: "Needle",
          options: [
            { value: "none", label: "None" },
            { value: "line", label: "Line" },
            { value: "gradient", label: "Gradient" },
            { value: "triangle", label: "Triangle" },
            { value: "polygon", label: "Polygon" },
          ],
          visibleWhen: ARC,
        },
        {
          type: "toggle",
          key: "ruler",
          label: "Ruler",
          visibleWhen: ARC,
        },
        { studio: "gaugeShowLabel", label: "Centre label" },
      ])}
    />
  );
}

import { CHART_COLOR_OPTIONS } from "@/components/docs/customize/color-options";
import { studioControls } from "@/components/docs/customize/studio-controls";
import { CalloutCustomizeControls } from "./callout.client";

// biome-ignore lint/performance/noBarrelFile: MDX imports the preview and panel from one place
export { CalloutCustomizePreview } from "./callout.client";

const CALLOUT_COLOR_OPTIONS = [
  { value: "currentColor", label: "Text", colors: ["var(--foreground)"] },
  ...CHART_COLOR_OPTIONS.filter((o) => o.value !== "var(--foreground)"),
];

export function CalloutCustomize() {
  return (
    <CalloutCustomizeControls
      controls={studioControls("area-chart", [
        "calloutPosition",
        "calloutDirection",
        { studio: "calloutColor", options: CALLOUT_COLOR_OPTIONS },
        "calloutLength",
        "calloutShelf",
        { studio: "calloutMarker", as: "segmented" },
        "calloutFilled",
        {
          type: "slider",
          key: "calloutMarkerSize",
          label: "Marker size",
          min: 3,
          max: 16,
          step: 1,
          suffix: "px",
          visibleWhen: [{ key: "calloutMarker", not: "none" }],
        },
        {
          type: "slider",
          key: "calloutFontSize",
          label: "Font size",
          min: 9,
          max: 16,
          step: 1,
          suffix: "px",
        },
        { type: "toggle", key: "calloutDashed", label: "Dashed leader" },
        { type: "toggle", key: "calloutShowEnd", label: "End callout" },
      ])}
    />
  );
}

import { CHART_COLOR_OPTIONS } from "@/components/docs/customize/color-options";
import { studioControls } from "@/components/docs/customize/studio-controls";
import { XAxisCustomizeControls } from "./x-axis.client";

// biome-ignore lint/performance/noBarrelFile: MDX imports the preview and panel from one place
export { XAxisCustomizePreview } from "./x-axis.client";

const ACTIVE_LABEL_COLOR_OPTIONS = [
  {
    value: "var(--chart-indicator-color)",
    label: "Indicator",
    colors: ["var(--chart-indicator-color)"],
  },
  ...CHART_COLOR_OPTIONS,
];

const isHighlight = [{ key: "xAxisHoverEffect", equals: "highlight" }];

export function XAxisCustomize() {
  return (
    <XAxisCustomizeControls
      controls={studioControls("line-chart", [
        { studio: "xAxisNumTicks", label: "Tick count" },
        { studio: "xAxisTickMode", as: "segmented" },
        {
          type: "toggle",
          key: "showDatePill",
          label: "X-axis pill",
        },
        {
          studio: "xAxisHoverEffect",
          as: "segmented",
          options: [
            { value: "auto", label: "Auto" },
            { value: "highlight", label: "Highlight" },
            { value: "fade", label: "Fade" },
            { value: "none", label: "None" },
          ],
        },
        {
          type: "slider",
          key: "tickerHalfWidth",
          label: "Fade zone",
          min: 10,
          max: 250,
          step: 20,
          suffix: "px",
          visibleWhen: [
            { key: "xAxisHoverEffect", equals: ["auto", "fade"] },
            { key: "showDatePill", truthy: true },
          ],
        },
        { studio: "xAxisHighlightRadius", visibleWhen: isHighlight },
        {
          type: "color",
          key: "activeLabelColor",
          label: "Active label",
          options: ACTIVE_LABEL_COLOR_OPTIONS,
          visibleWhen: isHighlight,
        },
      ])}
    />
  );
}

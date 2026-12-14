import { CHART_COLOR_OPTIONS } from "@/components/docs/customize/color-options";
import { patternControl } from "@/components/docs/customize/pattern-options";
import { studioControls } from "@/components/docs/customize/studio-controls";
import { WeekendsCustomizeControls } from "./weekends.client";

// biome-ignore lint/performance/noBarrelFile: MDX imports the preview and panel from one place
export { WeekendsCustomizePreview } from "./weekends.client";

const WEEKEND_COLOR_OPTIONS = [
  {
    value: "var(--chart-foreground-muted)",
    label: "Muted",
    colors: ["var(--chart-foreground-muted)"],
  },
  ...CHART_COLOR_OPTIONS.filter((o) => o.value.startsWith("var(--chart-")),
];

const isPattern = [{ key: "weekendsFillType", equals: "pattern" }];

export function WeekendsCustomize() {
  return (
    <WeekendsCustomizeControls
      controls={studioControls("line-chart", [
        "weekendsDays",
        {
          studio: "weekendsAlign",
          as: "segmented",
          options: [
            { value: "auto", label: "Auto" },
            { value: "centered", label: "Centered" },
          ],
        },
        { studio: "weekendsFillType", as: "segmented" },
        { studio: "weekendsColor", options: WEEKEND_COLOR_OPTIONS },
        "weekendsOpacity",
        { ...patternControl("weekendsPattern"), visibleWhen: isPattern },
        "weekendsPatternScale",
        {
          type: "slider",
          key: "weekendsPatternStrokeWidth",
          label: "Stroke width",
          min: 0.5,
          max: 3,
          step: 0.25,
          decimals: 2,
          visibleWhen: isPattern,
        },
      ])}
    />
  );
}

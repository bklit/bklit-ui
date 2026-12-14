import { patternControl } from "@/components/docs/customize/pattern-options";
import { studioControls } from "@/components/docs/customize/studio-controls";
import { DeadlineCustomizeControls } from "./deadline.client";

// biome-ignore lint/performance/noBarrelFile: MDX imports the preview and panel from one place
export { DeadlineCustomizePreview } from "./deadline.client";

export function DeadlineCustomize() {
  return (
    <DeadlineCustomizeControls
      controls={studioControls("line-chart", [
        "deadlinePosition",
        { type: "toggle", key: "deadlineShowLabel", label: "Label" },
        {
          type: "segmented",
          key: "deadlineLabelPosition",
          label: "Label position",
          options: [
            { value: "top", label: "Top" },
            { value: "bottom", label: "Bottom" },
          ],
          visibleWhen: [{ key: "deadlineShowLabel", truthy: true }],
        },
        {
          studio: "deadlineFillType",
          as: "segmented",
          options: [
            { value: "pattern", label: "Pattern" },
            { value: "gradient", label: "Gradient" },
            { value: "solid", label: "Solid" },
            { value: "none", label: "None" },
          ],
        },
        "deadlineColor",
        "deadlineOpacity",
        {
          ...patternControl("deadlinePattern"),
          visibleWhen: [{ key: "deadlineFillType", equals: "pattern" }],
        },
        "deadlinePatternScale",
        "deadlineFade",
        "deadlineFadeLength",
        "deadlineShowLine",
        { studio: "deadlineStrokeWidth", label: "Line width" },
        { studio: "deadlineStrokeStyle", label: "Line style" },
      ])}
    />
  );
}

import { chartColorControl } from "@/components/docs/customize/color-options";
import { studioControls } from "@/components/docs/customize/studio-controls";
import { DitherCustomizeControls } from "./dither.client";

// biome-ignore lint/performance/noBarrelFile: MDX imports the preview and panel from one place
export { DitherCustomizePreview } from "./dither.client";

const ditherOn = [{ key: "dither", truthy: true }];
const series = "area.series.0";

export function DitherCustomize() {
  return (
    <DitherCustomizeControls
      controls={studioControls("area-chart", [
        chartColorControl("color", "Colour"),
        { studio: "dither", componentId: series },
        { studio: "ditherCell", componentId: series, visibleWhen: ditherOn },
        { studio: "ditherGap", componentId: series, visibleWhen: ditherOn },
        { studio: "ditherGamma", componentId: series, visibleWhen: ditherOn },
        { studio: "ditherTint", componentId: series, visibleWhen: ditherOn },
        {
          studio: "ditherRelative",
          componentId: series,
          visibleWhen: ditherOn,
        },
        {
          type: "segmented",
          key: "ditherMatrix",
          label: "Matrix",
          options: [
            { value: "8", label: "8×8" },
            { value: "4", label: "4×4" },
          ],
          visibleWhen: ditherOn,
        },
      ])}
    />
  );
}

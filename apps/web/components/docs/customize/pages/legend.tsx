import { studioControls } from "@/components/docs/customize/studio-controls";
import { LegendCustomizeControls } from "./legend.client";

// biome-ignore lint/performance/noBarrelFile: MDX imports the preview and panel from one place
export { LegendCustomizePreview } from "./legend.client";

// Same colours as the preview's palettes (kept here: client exports aren't
// values on the server).
const BRAND = ["#0ea5e9", "#a855f7", "#f59e0b", "#10b981"];
const CHART = [1, 2, 3, 4].map((n) => `var(--chart-${n})`);
const STATUS = [
  "var(--chart-positive)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-negative)",
];
const MONO = [100, 70, 45, 25].map((pct) =>
  pct === 100
    ? "var(--foreground)"
    : `color-mix(in oklch, var(--foreground) ${pct}%, transparent)`
);

export function LegendCustomize() {
  return (
    <LegendCustomizeControls
      controls={studioControls("line-chart", [
        { studio: "legendLayout", label: "Layout", as: "segmented" },
        { type: "toggle", key: "showTitle", label: "Title" },
        {
          type: "color",
          key: "palette",
          label: "Colours",
          options: [
            { value: "brand", label: "Brand", colors: BRAND },
            { value: "chart", label: "Chart", colors: CHART },
            { value: "status", label: "Status", colors: STATUS },
            { value: "mono", label: "Mono", colors: MONO },
          ],
        },
        { studio: "legendShowMarker", label: "Markers" },
        {
          type: "segmented",
          key: "markerShape",
          label: "Marker shape",
          options: [
            { value: "circle", label: "Circle" },
            { value: "square", label: "Square" },
            { value: "bar", label: "Bar" },
          ],
          visibleWhen: [{ key: "legendShowMarker", truthy: true }],
        },
        {
          type: "segmented",
          key: "labelSize",
          label: "Label size",
          options: [
            { value: "xs", label: "XS" },
            { value: "sm", label: "SM" },
            { value: "base", label: "Base" },
          ],
        },
        { studio: "legendShowValue", label: "Values" },
        {
          type: "toggle",
          key: "showPercentage",
          label: "Percentage",
          visibleWhen: [{ key: "legendShowValue", truthy: true }],
        },
        { studio: "legendShowProgress", label: "Progress bars" },
        {
          type: "segmented",
          key: "progressHeight",
          label: "Bar height",
          options: [
            { value: "h-1", label: "Thin" },
            { value: "h-1.5", label: "Regular" },
            { value: "h-2.5", label: "Thick" },
          ],
          visibleWhen: [{ key: "legendShowProgress", truthy: true }],
        },
      ])}
    />
  );
}

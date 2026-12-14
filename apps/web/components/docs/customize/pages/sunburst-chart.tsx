import { studioControls } from "@/components/docs/customize/studio-controls";
import { SunburstChartCustomizeControls } from "./sunburst-chart.client";

// biome-ignore lint/performance/noBarrelFile: MDX imports the preview and panel from one place
export { SunburstChartCustomizePreview } from "./sunburst-chart.client";

const LABELS = [{ key: "sunburstShowLabels", truthy: true }] as const;

const swatch = (value: string, label: string) => ({
  value,
  label,
  colors: [value],
});

export function SunburstChartCustomize() {
  return (
    <SunburstChartCustomizeControls
      controls={studioControls("sunburst-chart", [
        {
          type: "color",
          key: "palette",
          label: "Colours",
          options: [
            {
              value: "chart",
              label: "Chart 1–5",
              colors: [
                "var(--chart-1)",
                "var(--chart-2)",
                "var(--chart-3)",
                "var(--chart-4)",
                "var(--chart-5)",
              ],
            },
            {
              value: "reverse",
              label: "Chart 5–1",
              colors: [
                "var(--chart-5)",
                "var(--chart-4)",
                "var(--chart-3)",
                "var(--chart-2)",
                "var(--chart-1)",
              ],
            },
            {
              value: "status",
              label: "Status",
              colors: [
                "var(--chart-positive)",
                "var(--chart-line-primary)",
                "var(--chart-line-secondary)",
                "var(--chart-negative)",
              ],
            },
            {
              value: "mono",
              label: "Mono",
              colors: ["var(--foreground)"],
            },
          ],
        },
        {
          type: "slider",
          key: "size",
          label: "Size",
          min: 280,
          max: 520,
          step: 10,
          suffix: "px",
        },
        { studio: "pieHoverOffset", label: "Hover pop" },
        { studio: "sunburstShowLabels", label: "Labels" },
        {
          studio: "sunburstLabelFontSize",
          label: "Label size",
          visibleWhen: LABELS,
        },
        {
          studio: "sunburstLabelColor",
          label: "Label colour",
          options: [
            swatch("var(--chart-label)", "Label"),
            swatch("var(--foreground)", "Foreground"),
            swatch("var(--chart-background)", "Background"),
            swatch("var(--chart-1)", "Chart 1"),
          ],
          visibleWhen: LABELS,
        },
        {
          studio: "sunburstLabelOutlineColor",
          label: "Outline colour",
          options: [
            swatch("var(--chart-background)", "Background"),
            swatch("var(--foreground)", "Foreground"),
            swatch("var(--chart-label)", "Label"),
            swatch("var(--chart-1)", "Chart 1"),
          ],
          visibleWhen: LABELS,
        },
        {
          studio: "sunburstLabelOutlineWidth",
          label: "Outline width",
          visibleWhen: LABELS,
        },
        { type: "toggle", key: "showBreadcrumb", label: "Breadcrumb" },
        { type: "toggle", key: "showCenter", label: "Centre" },
        { type: "toggle", key: "showHint", label: "Hint" },
        {
          type: "slider",
          key: "enterStaggerScale",
          label: "Enter stagger",
          min: 0.25,
          max: 2.5,
          step: 0.05,
          suffix: "×",
        },
      ])}
    />
  );
}

import { studioControls } from "@/components/docs/customize/studio-controls";
import { RadialChartCustomizeControls } from "./radial-chart.client";

// biome-ignore lint/performance/noBarrelFile: MDX imports the preview and panel from one place
export { RadialChartCustomizePreview } from "./radial-chart.client";

export function RadialChartCustomize() {
  return (
    <RadialChartCustomizeControls
      controls={studioControls("radial-chart", [
        {
          type: "color",
          key: "palette",
          label: "Colours",
          options: [
            {
              value: "chart",
              label: "Chart 1–3",
              colors: ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)"],
            },
            {
              value: "warm",
              label: "Chart 3–5",
              colors: ["var(--chart-3)", "var(--chart-4)", "var(--chart-5)"],
            },
            {
              value: "status",
              label: "Status",
              colors: [
                "var(--chart-positive)",
                "var(--chart-line-secondary)",
                "var(--chart-negative)",
              ],
            },
            {
              value: "mono",
              label: "Mono",
              colors: [
                "var(--foreground)",
                "var(--muted-foreground)",
                "var(--chart-1)",
              ],
            },
          ],
        },
        "radialRows",
        "radialDotSize",
        { studio: "radialDotLayout", as: "segmented" },
        { studio: "radialGhost", label: "Yesterday ghost" },
        "radialAnnotations",
        { studio: "radialScrubberVariant", label: "Scrubber" },
        { studio: "radialAxisCircle", label: "Centre circle" },
        { studio: "radialCenterGradient", label: "Centre gradient" },
        { studio: "showLegend", label: "Legend" },
        {
          studio: "radialLegendValues",
          label: "Legend totals",
          visibleWhen: [{ key: "showLegend", truthy: true }],
        },
        {
          studio: "radialFadedOpacity",
          label: "Legend hover fade",
          visibleWhen: [{ key: "showLegend", truthy: true }],
        },
      ])}
    />
  );
}

import { chartColorControl } from "@/components/docs/customize/color-options";
import { studioControls } from "@/components/docs/customize/studio-controls";
import type { CustomizeColorControl } from "@/components/docs/customize/types";
import { ChoroplethChartCustomizeControls } from "./choropleth-chart.client";

// biome-ignore lint/performance/noBarrelFile: MDX imports the preview and panel from one place
export { ChoroplethChartCustomizePreview } from "./choropleth-chart.client";

const swatch = (value: string, label: string) => ({
  value,
  label,
  colors: [value],
});

const CHOROPLETH_FILL_OPTIONS: CustomizeColorControl["options"] = [
  swatch("var(--chart-scale-03)", "Scale 3"),
  swatch("var(--chart-scale-05)", "Scale 5"),
  swatch("var(--chart-1)", "Chart 1"),
  swatch("var(--chart-2)", "Chart 2"),
  swatch("var(--chart-3)", "Chart 3"),
  swatch("var(--chart-4)", "Chart 4"),
  swatch("var(--chart-5)", "Chart 5"),
];

const CHOROPLETH_STROKE_OPTIONS: CustomizeColorControl["options"] = [
  swatch("var(--background)", "Background"),
  swatch("var(--chart-grid)", "Grid"),
  swatch("var(--color-muted-foreground)", "Muted"),
  swatch("var(--foreground)", "Foreground"),
];

export function ChoroplethChartCustomize() {
  return (
    <ChoroplethChartCustomizeControls
      controls={studioControls("choropleth-chart", [
        { studio: "choroplethRender", as: "segmented" },
        {
          ...chartColorControl("fill", "Fill", CHOROPLETH_FILL_OPTIONS),
          disabledWhen: [{ key: "choroplethAnalytics", truthy: true }],
        },
        "choroplethAnalytics",
        {
          studio: "choroplethFeatureStroke",
          label: "Border",
          options: CHOROPLETH_STROKE_OPTIONS,
        },
        { studio: "choroplethFeatureStrokeWidth", label: "Border width" },
        { studio: "choroplethFeatureFadedOpacity", label: "Faded on hover" },
        "showGraticule",
        { studio: "choroplethShowMarkers", label: "Markers" },
        {
          studio: "choroplethMarkerSize",
          label: "Marker size",
          visibleWhen: [{ key: "choroplethShowMarkers", truthy: true }],
        },
        {
          studio: "choroplethMarkerPulse",
          label: "Marker pulse",
          as: "segmented",
          visibleWhen: [{ key: "choroplethShowMarkers", truthy: true }],
        },
        { type: "toggle", key: "zoomEnabled", label: "Zoom & pan" },
        { studio: "choroplethClickZoom", label: "Click to zoom" },
        { studio: "choroplethOverviewView", label: "Camera", as: "segmented" },
        {
          studio: "choroplethOverviewYaw",
          label: "Camera yaw",
          visibleWhen: [{ key: "choroplethOverviewView", not: "flat" }],
        },
        {
          studio: "choroplethOverviewTilt",
          label: "Camera tilt",
          visibleWhen: [{ key: "choroplethOverviewView", not: "flat" }],
        },
      ])}
    />
  );
}

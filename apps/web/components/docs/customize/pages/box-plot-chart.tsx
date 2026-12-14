import { studioControls } from "@/components/docs/customize/studio-controls";
import { BoxPlotChartCustomizeControls } from "./box-plot-chart.client";

// biome-ignore lint/performance/noBarrelFile: MDX imports the preview and panel from one place
export { BoxPlotChartCustomizePreview } from "./box-plot-chart.client";

export function BoxPlotChartCustomize() {
  return (
    <BoxPlotChartCustomizeControls
      controls={studioControls("box-plot-chart", [
        { studio: "barOrientation", componentId: "chart" },
        {
          studio: "boxPlotFill",
          label: "Box colour",
          disabledWhen: [{ key: "boxPlotRowColors", truthy: true }],
        },
        {
          studio: "boxPlotRowColors",
          label: "Row colours",
        },
        {
          type: "select",
          key: "boxPlotPattern",
          label: "Pattern",
          options: [
            { value: "none", label: "None" },
            { value: "diagonal-up", label: "Diagonal" },
            { value: "vertical", label: "Vertical" },
            { value: "horizontal", label: "Horizontal" },
            { value: "grid", label: "Grid" },
            { value: "dots", label: "Dots" },
          ],
        },
        { studio: "boxPlotRadius", label: "Corner radius" },
        { studio: "barGap", componentId: "chart" },
        {
          studio: "boxPlotWhiskerRule",
          label: "Whisker reach",
          as: "segmented",
        },
        { studio: "boxPlotWhiskerDashed", label: "Dashed whiskers" },
        { studio: "boxPlotWhiskerCapWidth", label: "Whisker cap width" },
        {
          studio: "boxPlotShowOutliers",
          visibleWhen: [{ key: "boxPlotWhiskerRule", equals: "iqr" }],
        },
        { studio: "boxPlotMedianStrokeWidth", label: "Median width" },
        { studio: "gridHorizontal", label: "Grid" },
        { studio: "barShowCrosshair", label: "Crosshair" },
        {
          type: "slider",
          key: "animationDuration",
          label: "Duration",
          min: 200,
          max: 3000,
          step: 50,
          suffix: "ms",
        },
      ])}
    />
  );
}

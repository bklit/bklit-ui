import type { StudioUrlState } from "@/lib/studio-parsers";

/** Applied when switching to the treemap in Studio: the chart's own timing. */
export const treemapChartDefaults: Partial<StudioUrlState> = {
  showLegend: false,
  hiddenComponents: "treemap.legend",
  legendPlacement: "bottom",
  legendAlign: "center",
  legendLayout: "horizontal",
  motionDuration: 0.8,
  animationDuration: 800,
  motionEase: "custom",
  motionBezier: "0.65, 0, 0.15, 1",
};

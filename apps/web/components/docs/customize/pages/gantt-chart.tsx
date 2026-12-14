import { studioControls } from "@/components/docs/customize/studio-controls";
import { GanttChartCustomizeControls } from "./gantt-chart.client";

// biome-ignore lint/performance/noBarrelFile: MDX imports the preview and panel from one place
export { GanttChartCustomizePreview } from "./gantt-chart.client";

export function GanttChartCustomize() {
  return (
    <GanttChartCustomizeControls
      controls={studioControls("gantt-chart", [
        "ganttRowHeight",
        "ganttBarHeight",
        { studio: "ganttRadius", label: "Bar radius" },
        { studio: "ganttTrack", label: "Track" },
        { studio: "ganttShowProgress", label: "Progress" },
        "ganttDimOnHover",
        "ganttRevealed",
        "ganttPannable",
        { studio: "ganttTodayShowDate", label: "Today date" },
        { type: "toggle", key: "showWeekends", label: "Weekends" },
        {
          studio: "weekendsFillType",
          label: "Weekend fill",
          as: "segmented",
          visibleWhen: [{ key: "showWeekends", truthy: true }],
        },
        "ganttGridHorizontal",
        { studio: "ganttGridDashed", label: "Dashed grid" },
        { studio: "ganttGridFade", label: "Grid fade", as: "segmented" },
        { studio: "ganttTooltipCrosshair", label: "Crosshair" },
        { studio: "ganttTooltipPill", label: "X-axis pill" },
      ])}
    />
  );
}

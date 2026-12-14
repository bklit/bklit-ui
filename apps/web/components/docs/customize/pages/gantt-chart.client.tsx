"use client";

import { SubscriptionsGantt } from "@/components/charts/gantt/gantt-examples";
import { useCustomize } from "@/components/docs/customize/customize-context";
import { CustomizePanel } from "@/components/docs/customize/customize-panel";
import { jsx, prop, snippet } from "@/components/docs/customize/snippet";
import type { CustomizeControl } from "@/components/docs/customize/types";

const DEFAULTS = {
  ganttRowHeight: 44,
  ganttBarHeight: 20,
  ganttRadius: 5,
  ganttTrack: true,
  ganttShowProgress: true,
  ganttDimOnHover: true,
  ganttRevealed: false,
  ganttPannable: true,
  ganttTodayShowDate: true,
  showWeekends: false,
  weekendsFillType: "pattern",
  ganttGridHorizontal: false,
  ganttGridDashed: false,
  ganttGridFade: "none",
  ganttTooltipCrosshair: true,
  ganttTooltipPill: true,
};

type Values = typeof DEFAULTS;

const GRID_DASH = "3 3";

function gridFade(value: string): boolean | "top" | "bottom" {
  if (value === "both") {
    return true;
  }
  return value === "top" || value === "bottom" ? value : false;
}

export function GanttChartCustomizePreview() {
  const { values, setValue, replay } = useCustomize(DEFAULTS);
  return (
    <div className="w-full">
      <SubscriptionsGantt
        key={replay}
        options={{
          chart: {
            rowHeight: values.ganttRowHeight,
            barHeight: values.ganttBarHeight,
            pannable: values.ganttPannable,
            revealed: values.ganttRevealed,
            onRevealedChange: (revealed) => setValue("ganttRevealed", revealed),
          },
          bars: {
            radius: values.ganttRadius,
            track: values.ganttTrack,
            showProgress: values.ganttShowProgress,
            dimOnHover: values.ganttDimOnHover,
          },
          today: { showDate: values.ganttTodayShowDate },
          weekends: values.showWeekends
            ? {
                fillType: values.weekendsFillType as "pattern" | "solid",
              }
            : undefined,
          grid: {
            horizontal: values.ganttGridHorizontal,
            strokeDasharray: values.ganttGridDashed ? GRID_DASH : undefined,
            fadeVertical: gridFade(values.ganttGridFade),
          },
          tooltip: {
            showCrosshair: values.ganttTooltipCrosshair,
            showDatePill: values.ganttTooltipPill,
          },
        }}
      />
    </div>
  );
}

function ganttSnippet(values: Values) {
  const fade = gridFade(values.ganttGridFade);
  const body = jsx(
    "GanttChart",
    [
      "data={data}",
      "config={config}",
      prop("rowHeight", values.ganttRowHeight, 44),
      prop("barHeight", values.ganttBarHeight, 20),
      prop("defaultRevealed", values.ganttRevealed, false),
      prop("pannable", values.ganttPannable, true),
    ],
    [
      '<GanttLabels title="Customer" />',
      '<GanttAxis position="top" />',
      values.showWeekends &&
        jsx("GanttWeekends", [
          prop("fillType", values.weekendsFillType, "pattern"),
        ]),
      jsx("GanttToday", [prop("showDate", values.ganttTodayShowDate, true)]),
      jsx("GanttGrid", [
        prop("horizontal", values.ganttGridHorizontal, false),
        prop("strokeDasharray", values.ganttGridDashed ? GRID_DASH : null),
        typeof fade === "string" ? prop("fadeVertical", fade) : null,
        fade === true ? "fadeVertical" : null,
      ]),
      jsx("GanttBars", [
        prop("radius", values.ganttRadius, 5),
        prop("track", values.ganttTrack, true),
        prop("showProgress", values.ganttShowProgress, true),
        prop("dimOnHover", values.ganttDimOnHover, true),
      ]),
      '<GanttAxis position="bottom" />',
      jsx("GanttTooltip", [
        prop("showCrosshair", values.ganttTooltipCrosshair, true),
        prop("showDatePill", values.ganttTooltipPill, true),
      ]),
    ]
  );
  return snippet(
    [
      "GanttAxis",
      "GanttBars",
      "GanttChart",
      "GanttGrid",
      "GanttLabels",
      "GanttToday",
      "GanttTooltip",
      values.showWeekends && "GanttWeekends",
    ],
    body
  );
}

export function GanttChartCustomizeControls({
  controls,
}: {
  controls: CustomizeControl[];
}) {
  return (
    <CustomizePanel
      code={ganttSnippet}
      controls={controls}
      defaults={DEFAULTS}
    />
  );
}

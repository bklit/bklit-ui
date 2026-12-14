"use client";

import {
  ChartTooltip,
  Deadline,
  type DeadlineFillType,
  Grid,
  Line,
  LineChart,
  type PatternPresetId,
  XAxis,
} from "@bklitui/ui/charts";
import { curveCatmullRom } from "d3-shape";
import { useCustomize } from "@/components/docs/customize/customize-context";
import { CustomizePanel } from "@/components/docs/customize/customize-panel";
import { jsx, prop, snippet } from "@/components/docs/customize/snippet";
import type {
  CustomizeControl,
  CustomizeValue,
} from "@/components/docs/customize/types";
import {
  PROJECT_DUE_DATE,
  projectProgressData,
} from "@/components/docs/date-highlights-demo";

const smooth = curveCatmullRom.alpha(0.5);
const LAST_INDEX = projectProgressData.length - 1;
const DUE_INDEX = projectProgressData.findIndex(
  (row) => row.date.getTime() === PROJECT_DUE_DATE.getTime()
);

/** `Deadline`'s own `fillOpacity` default per fill type. */
const OPACITY_DEFAULT: Record<string, number> = {
  pattern: 0.3,
  gradient: 0.12,
  solid: 0.06,
  none: 0.3,
};

const DEFAULT_COLOR = "var(--chart-negative)";

const DEFAULTS = {
  deadlinePosition: Math.round((DUE_INDEX / LAST_INDEX) * 100) / 100,
  deadlineShowLabel: true,
  deadlineLabelPosition: "top",
  deadlineFillType: "pattern",
  deadlineColor: DEFAULT_COLOR,
  deadlineOpacity: 0.3,
  deadlinePattern: "diagonal-up",
  deadlinePatternScale: 1.5,
  deadlineFade: true,
  deadlineFadeLength: 0.5,
  deadlineShowLine: true,
  deadlineStrokeWidth: 1,
  deadlineStrokeStyle: "solid",
};

type Values = typeof DEFAULTS;

const DAY_LABEL = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
});

function deadlineDate(position: number) {
  const index = Math.round(Math.min(1, Math.max(0, position)) * LAST_INDEX);
  return projectProgressData[index]?.date ?? PROJECT_DUE_DATE;
}

function deadlineProps(values: Values) {
  const date = deadlineDate(values.deadlinePosition);
  return {
    date,
    label: values.deadlineShowLabel
      ? `Due ${DAY_LABEL.format(date)}`
      : undefined,
    labelPosition: values.deadlineLabelPosition as "top" | "bottom",
    fillType: values.deadlineFillType as DeadlineFillType,
    color:
      values.deadlineColor === DEFAULT_COLOR ? undefined : values.deadlineColor,
    fillOpacity: values.deadlineOpacity,
    pattern: values.deadlinePattern as PatternPresetId,
    patternScale: values.deadlinePatternScale,
    fade: values.deadlineFade,
    fadeLength: values.deadlineFadeLength,
    showLine: values.deadlineShowLine,
    strokeWidth: values.deadlineStrokeWidth,
    strokeDasharray:
      values.deadlineStrokeStyle === "dashed" ? "4,4" : undefined,
  };
}

export function DeadlineCustomizePreview() {
  const { values, replay } = useCustomize(DEFAULTS);
  return (
    <div className="w-full">
      <LineChart data={projectProgressData} key={replay}>
        <Grid horizontal />
        <Deadline {...deadlineProps(values)} />
        <Line curve={smooth} dataKey="scope" stroke="var(--chart-4)" />
        <Line curve={smooth} dataKey="started" stroke="var(--chart-2)" />
        <Line curve={smooth} dataKey="completed" stroke="var(--chart-1)" />
        <XAxis />
        <ChartTooltip />
      </LineChart>
    </div>
  );
}

function deadlineSnippet(values: Values) {
  const p = deadlineProps(values);
  const filled = p.fillType !== "none";
  const date = p.date;
  const deadline = jsx("Deadline", [
    `date={new Date(${date.getFullYear()}, ${date.getMonth()}, ${date.getDate()})}`,
    prop("label", p.label),
    p.label ? prop("labelPosition", p.labelPosition, "top") : null,
    prop("fillType", p.fillType, "pattern"),
    prop("color", p.color),
    filled
      ? prop("fillOpacity", p.fillOpacity, OPACITY_DEFAULT[p.fillType])
      : null,
    p.fillType === "pattern" ? prop("pattern", p.pattern, "diagonal-up") : null,
    p.fillType === "pattern" ? prop("patternScale", p.patternScale, 1.5) : null,
    filled ? prop("fade", p.fade, true) : null,
    filled && p.fade ? prop("fadeLength", p.fadeLength, 0.5) : null,
    prop("showLine", p.showLine, true),
    p.showLine ? prop("strokeWidth", p.strokeWidth, 1) : null,
    p.showLine ? prop("strokeDasharray", p.strokeDasharray) : null,
  ]);
  const line = (key: string, color: string) =>
    jsx("Line", [
      "curve={curveCatmullRom.alpha(0.5)}",
      prop("dataKey", key),
      prop("stroke", color),
    ]);
  return snippet(
    ["LineChart", "Grid", "Deadline", "Line", "XAxis", "ChartTooltip"],
    jsx(
      "LineChart",
      ["data={data}"],
      [
        "<Grid horizontal />",
        deadline,
        line("scope", "var(--chart-4)"),
        line("started", "var(--chart-2)"),
        line("completed", "var(--chart-1)"),
        "<XAxis />",
        "<ChartTooltip />",
      ]
    ),
    { extraImports: ['import { curveCatmullRom } from "d3-shape";'] }
  );
}

/** Switching fill type moves an untouched opacity to that type's default. */
function onChange(
  key: string,
  value: CustomizeValue,
  set: (key: string, value: CustomizeValue) => void,
  values: Values
) {
  if (
    key === "deadlineFillType" &&
    values.deadlineOpacity === OPACITY_DEFAULT[values.deadlineFillType]
  ) {
    set("deadlineOpacity", OPACITY_DEFAULT[String(value)] ?? 0.3);
  }
  set(key, value);
}

export function DeadlineCustomizeControls({
  controls,
}: {
  controls: CustomizeControl[];
}) {
  return (
    <CustomizePanel
      code={deadlineSnippet}
      controls={controls}
      defaults={DEFAULTS}
      onChange={onChange}
    />
  );
}

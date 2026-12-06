import {
  GANTT_STUDIO_DATASETS,
  ganttStudioDataSnippet,
} from "./gantt-studio-data";
import {
  deadlineControlGroups,
  standardLegendControlGroups,
  weekendsControlGroups,
} from "./registry-control-groups";
import { controlGroup } from "./sidebar-control-templates";
import type { StudioUrlState } from "./studio-parsers";
import type { StudioComponentDefinition, StudioControlGroup } from "./types";

/* ---- Controls ------------------------------------------------------------ */

/** GanttChart root (layer "GanttChart") — the "Data" group shows in the data panel. */
export const ganttChartControlGroups: StudioControlGroup[] = [
  controlGroup("Data", [
    {
      type: "select",
      key: "ganttData",
      label: "Dataset",
      options: [
        { value: "project", label: "Project plan (links + progress)" },
        { value: "subscriptions", label: "Subscriptions (patterns)" },
        { value: "roadmap", label: "Roadmap (gradients)" },
      ],
    },
  ]),
  controlGroup("View", [
    {
      type: "select",
      key: "ganttScale",
      label: "Scale",
      options: [
        { value: "week", label: "Week" },
        { value: "month", label: "Month" },
      ],
    },
    { type: "boolean", key: "ganttRevealed", label: "Reveal past" },
    { type: "boolean", key: "ganttPannable", label: "Pan + pinch zoom" },
    { type: "boolean", key: "ganttSelectable", label: "Click to select" },
  ]),
  controlGroup("Layout", [
    {
      type: "number",
      key: "ganttRowHeight",
      label: "Row height",
      min: 28,
      max: 64,
      step: 2,
      unit: "px",
    },
    {
      type: "number",
      key: "ganttBarHeight",
      label: "Bar height",
      min: 8,
      max: 40,
      step: 1,
      unit: "px",
    },
    {
      type: "number",
      key: "ganttBodyHeight",
      label: "Max rows height",
      min: 0,
      max: 600,
      step: 20,
      unit: "px",
      input: "number",
    },
  ]),
];

const labelsControlGroups: StudioControlGroup[] = [
  controlGroup("Column", [
    { type: "text", key: "ganttLabelTitle", label: "Title" },
    {
      type: "number",
      key: "ganttLabelWidth",
      label: "Width",
      min: 120,
      max: 320,
      step: 4,
      unit: "px",
    },
  ]),
];

const bottomAxisControlGroups: StudioControlGroup[] = [
  controlGroup("Hover", [
    {
      type: "select",
      key: "ganttAxisHover",
      label: "Labels",
      options: [
        { value: "auto", label: "Auto (fade with pill)" },
        { value: "fade", label: "Fade near pill" },
        { value: "highlight", label: "Highlight hovered day" },
        { value: "none", label: "None" },
      ],
    },
  ]),
];

const todayControlGroups: StudioControlGroup[] = [
  controlGroup("Chip", [
    { type: "text", key: "ganttTodayLabel", label: "Label" },
    { type: "boolean", key: "ganttTodayShowDate", label: "Show date" },
  ]),
];

const gridControlGroups: StudioControlGroup[] = [
  controlGroup("Lines", [
    {
      type: "select",
      key: "ganttGridTiers",
      label: "Tiers",
      options: [
        { value: "all", label: "Month, week, day" },
        { value: "month-week", label: "Month, week" },
        { value: "month", label: "Month" },
      ],
    },
    { type: "boolean", key: "ganttGridDashed", label: "Dashed" },
    {
      type: "select",
      key: "ganttGridFade",
      label: "Fade",
      options: [
        { value: "none", label: "None" },
        { value: "top", label: "Top" },
        { value: "bottom", label: "Bottom" },
        { value: "both", label: "Top + bottom" },
      ],
    },
    { type: "boolean", key: "ganttGridHorizontal", label: "Row dividers" },
  ]),
];

/** Weekends in a Gantt: same controls as other charts, minus `align`. */
const ganttWeekendsControlGroups: StudioControlGroup[] =
  weekendsControlGroups.map((group) => ({
    ...group,
    controls: group.controls.filter(
      (c) => !("key" in c && c.key === "weekendsAlign")
    ),
  }));

const dependenciesControlGroups: StudioControlGroup[] = [
  controlGroup("Shape", [
    {
      type: "select",
      key: "ganttDepCurve",
      label: "Route",
      options: [
        { value: "step", label: "Step" },
        { value: "bump", label: "Curve" },
      ],
    },
    {
      type: "select",
      key: "ganttDepCorner",
      label: "Corners",
      options: [
        { value: "round", label: "Round" },
        { value: "bevel", label: "Angled" },
        { value: "miter", label: "Square" },
      ],
      visibleWhen: { key: "ganttDepCurve", equals: "step" },
    },
    {
      type: "number",
      key: "ganttDepCornerRadius",
      label: "Corner size",
      min: 0,
      max: 16,
      step: 1,
      unit: "px",
      visibleWhen: [
        { key: "ganttDepCurve", equals: "step" },
        { key: "ganttDepCorner", not: "miter" },
      ],
    },
  ]),
  controlGroup("Stroke", [
    { type: "boolean", key: "ganttDepDashed", label: "Dashed" },
    {
      type: "number",
      key: "ganttDepStrokeWidth",
      label: "Width",
      min: 0.5,
      max: 4,
      step: 0.25,
    },
    {
      type: "number",
      key: "ganttDepOpacity",
      label: "Opacity",
      min: 0.1,
      max: 1,
      step: 0.05,
      format: { style: "percent" },
    },
    { type: "boolean", key: "ganttDepArrow", label: "Arrowheads" },
    { type: "boolean", key: "ganttDepStartDot", label: "Start dot" },
  ]),
  controlGroup("Interaction", [
    {
      type: "boolean",
      key: "ganttDepFlow",
      label: "Selected dashes flow",
      visibleWhen: { key: "ganttDepDashed", truthy: true },
    },
    { type: "boolean", key: "ganttDepConnect", label: "Drag to connect" },
    { type: "boolean", key: "ganttDepDisconnect", label: "Remove button" },
  ]),
];

const barsControlGroups: StudioControlGroup[] = [
  controlGroup("Bars", [
    {
      type: "number",
      key: "ganttRadius",
      label: "Radius",
      min: 0,
      max: 20,
      step: 1,
      unit: "px",
    },
    {
      type: "number",
      key: "ganttGap",
      label: "Segment gap",
      min: 0,
      max: 8,
      step: 1,
      unit: "px",
    },
    { type: "boolean", key: "ganttStartLabel", label: "Start date label" },
    { type: "boolean", key: "ganttDimOnHover", label: "Dim other rows" },
  ]),
  controlGroup("Track", [
    { type: "boolean", key: "ganttTrack", label: "Track" },
    {
      type: "number",
      key: "ganttTrackPadding",
      label: "Padding",
      min: 0,
      max: 10,
      step: 1,
      unit: "px",
      visibleWhen: { key: "ganttTrack", truthy: true },
    },
  ]),
  controlGroup("Progress", [
    { type: "boolean", key: "ganttShowProgress", label: "Show progress" },
    {
      type: "number",
      key: "ganttProgressOpacity",
      label: "Remaining",
      min: 0.05,
      max: 1,
      step: 0.05,
      format: { style: "percent" },
      visibleWhen: { key: "ganttShowProgress", truthy: true },
    },
  ]),
];

const tooltipControlGroups: StudioControlGroup[] = [
  controlGroup("Tooltip", [
    { type: "boolean", key: "ganttTooltipCrosshair", label: "Crosshair" },
    { type: "boolean", key: "ganttTooltipPill", label: "Date pill" },
    { type: "boolean", key: "ganttTooltipBubble", label: "Bubble" },
    { type: "boolean", key: "ganttTooltipAnimate", label: "Ease between days" },
  ]),
];

/* ---- Layer tree ---------------------------------------------------------- */

export function resolveGanttComponents(): StudioComponentDefinition[] {
  const chartId = "gantt.chart";
  const child = (
    id: string,
    label: string,
    kind: StudioComponentDefinition["kind"],
    controlGroups: StudioControlGroup[] = []
  ): StudioComponentDefinition => ({
    id: `gantt.${id}`,
    label,
    parentId: chartId,
    kind,
    controlGroups,
  });
  return [
    {
      id: chartId,
      label: "GanttChart",
      kind: "chart",
      treeIcon: "layers",
      controlGroups: ganttChartControlGroups,
    },
    child("legend", "Legend", "chart", standardLegendControlGroups),
    child("labels", "GanttLabels", "chart", labelsControlGroups),
    child("axis-top", "GanttAxis (top)", "chart"),
    child("today", "GanttToday", "chart", todayControlGroups),
    // Not `.weekends` / `.deadline`: those ids are opt-in (hidden by default)
    // on other charts; in a Gantt they're on by default.
    child(
      "weekend-bands",
      "GanttWeekends",
      "chart",
      ganttWeekendsControlGroups
    ),
    child("grid", "GanttGrid", "chart", gridControlGroups),
    child("deadline-marker", "GanttDeadline", "chart", deadlineControlGroups),
    child(
      "dependencies",
      "GanttDependencies",
      "series",
      dependenciesControlGroups
    ),
    child("bars", "GanttBars", "series", barsControlGroups),
    child(
      "axis-bottom",
      "GanttAxis (bottom)",
      "chart",
      bottomAxisControlGroups
    ),
    child("tooltip", "GanttTooltip", "chart", tooltipControlGroups),
  ];
}

/** Studio layer id (after `gantt.`). */
export type GanttLayer =
  | "legend"
  | "labels"
  | "axis-top"
  | "today"
  | "weekend-bands"
  | "grid"
  | "deadline-marker"
  | "dependencies"
  | "bars"
  | "axis-bottom"
  | "tooltip";

/* ---- Shared prop mapping (preview + codegen) ----------------------------- */

const GRID_TIERS: Record<
  StudioUrlState["ganttGridTiers"],
  Array<"month" | "week" | "day">
> = {
  all: ["month", "week", "day"],
  "month-week": ["month", "week"],
  month: ["month"],
};

export function ganttGridTiers(state: StudioUrlState) {
  return GRID_TIERS[state.ganttGridTiers] ?? GRID_TIERS.all;
}

export function ganttGridFade(
  state: StudioUrlState
): boolean | "top" | "bottom" {
  if (state.ganttGridFade === "both") {
    return true;
  }
  return state.ganttGridFade === "none" ? false : state.ganttGridFade;
}

export function ganttLabelTitle(state: StudioUrlState): string {
  return state.ganttLabelTitle || GANTT_STUDIO_DATASETS[state.ganttData].title;
}

/* ---- Codegen ------------------------------------------------------------- */

/** `name={value}` / `name="value"` when `value` differs from the default. */
function prop(
  name: string,
  value: string | number | boolean,
  fallback: string | number | boolean
): string {
  if (value === fallback) {
    return "";
  }
  if (value === true) {
    return name;
  }
  return typeof value === "string"
    ? `${name}="${value}"`
    : `${name}={${value}}`;
}

const join = (parts: string[]) => {
  const props = parts.filter(Boolean);
  return props.length > 0 ? ` ${props.join(" ")}` : "";
};

function chartProps(state: StudioUrlState): string {
  const { variable } = GANTT_STUDIO_DATASETS[state.ganttData];
  return join([
    `data={${variable}}`,
    "config={config}",
    prop("defaultScale", state.ganttScale, "month"),
    prop("defaultRevealed", state.ganttRevealed, false),
    prop("rowHeight", state.ganttRowHeight, 44),
    prop("barHeight", state.ganttBarHeight, 20),
    prop("bodyHeight", state.ganttBodyHeight, 0),
    prop("pannable", state.ganttPannable, true),
    prop("selectable", state.ganttSelectable, true),
  ]);
}

function gridLine(state: StudioUrlState): string {
  const tiers = ganttGridTiers(state);
  const fade = ganttGridFade(state);
  let fadeProp = "";
  if (fade === true) {
    fadeProp = "fadeVertical";
  } else if (fade) {
    fadeProp = `fadeVertical="${fade}"`;
  }
  return `  <GanttGrid${join([
    tiers.length === 3 ? "" : `tiers={${JSON.stringify(tiers)}}`,
    prop("horizontal", state.ganttGridHorizontal, false),
    fadeProp,
    state.ganttGridDashed ? 'strokeDasharray="3 3"' : "",
  ])} />`;
}

function dependenciesLine(state: StudioUrlState): string {
  const step = state.ganttDepCurve === "step";
  return `  <GanttDependencies${join([
    prop("curve", state.ganttDepCurve, "step"),
    step ? prop("corner", state.ganttDepCorner, "round") : "",
    step ? prop("cornerRadius", state.ganttDepCornerRadius, 6) : "",
    state.ganttDepDashed ? 'strokeDasharray="4 4"' : "",
    prop("strokeWidth", state.ganttDepStrokeWidth, 1.5),
    prop("strokeOpacity", state.ganttDepOpacity, 0.5),
    state.ganttDepArrow ? "" : 'markerEnd="none"',
    state.ganttDepStartDot ? 'markerStart="dot"' : "",
    prop("flow", state.ganttDepFlow, true),
    state.ganttDepConnect ? "onConnect={addDependency}" : "",
    state.ganttDepDisconnect ? "onDisconnect={removeDependency}" : "",
  ])} />`;
}

function barsLine(state: StudioUrlState): string {
  return `  <GanttBars${join([
    prop("track", state.ganttTrack, true),
    state.ganttTrack ? prop("trackPadding", state.ganttTrackPadding, 4) : "",
    prop("radius", state.ganttRadius, 5),
    prop("gap", state.ganttGap, 3),
    prop("dimOnHover", state.ganttDimOnHover, true),
    prop("startLabel", state.ganttStartLabel, true),
    prop("showProgress", state.ganttShowProgress, true),
    prop("progressRemainingOpacity", state.ganttProgressOpacity, 0.35),
  ])} />`;
}

function weekendsLine(state: StudioUrlState): string {
  return `  <GanttWeekends${join([
    prop("fillType", state.weekendsFillType, "pattern"),
    prop("fillOpacity", state.weekendsOpacity, 0.22),
  ])} />`;
}

function deadlineLine(state: StudioUrlState): string {
  return `  <GanttDeadline${join([
    "date={freeze}",
    prop("fillType", state.deadlineFillType, "pattern"),
    prop("fade", state.deadlineFade, true),
    prop("label", state.deadlineLabel, ""),
  ])} />`;
}

export function ganttCodegen(
  state: StudioUrlState,
  visible: (layer: GanttLayer) => boolean
) {
  const lines = [
    visible("labels")
      ? `  <GanttLabels${join([
          `title="${ganttLabelTitle(state)}"`,
          prop("width", state.ganttLabelWidth, 232),
        ])} />`
      : "",
    visible("axis-top") ? '  <GanttAxis position="top" />' : "",
    visible("today")
      ? `  <GanttToday${join([
          prop("label", state.ganttTodayLabel, "Today"),
          prop("showDate", state.ganttTodayShowDate, true),
        ])} />`
      : "",
    visible("weekend-bands") ? weekendsLine(state) : "",
    visible("grid") ? gridLine(state) : "",
    visible("deadline-marker") ? deadlineLine(state) : "",
    visible("dependencies") ? dependenciesLine(state) : "",
    visible("bars") ? barsLine(state) : "",
    visible("axis-bottom")
      ? `  <GanttAxis${join([
          'position="bottom"',
          prop("hoverEffect", state.ganttAxisHover, "auto"),
        ])} />`
      : "",
    visible("tooltip")
      ? `  <GanttTooltip${join([
          prop("showCrosshair", state.ganttTooltipCrosshair, true),
          prop("showDatePill", state.ganttTooltipPill, true),
          prop("showBubble", state.ganttTooltipBubble, true),
          prop("animate", state.ganttTooltipAnimate, true),
        ])} />`
      : "",
  ].filter(Boolean);
  return {
    code: `<GanttChart${chartProps(state)}>\n${lines.join("\n")}\n</GanttChart>`,
    data: ganttStudioDataSnippet(state.ganttData),
  };
}

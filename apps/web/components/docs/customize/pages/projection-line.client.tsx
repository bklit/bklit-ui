"use client";

import {
  buildProjectionPath,
  ChartTooltip,
  Grid,
  Line,
  LineChart,
  LineSeriesTerminalMarker,
  type ProjectionAreaFill,
  type ProjectionCurveKind,
  ProjectionLine,
  type ProjectionStrokeStyle,
  XAxis,
} from "@bklitui/ui/charts";
import { useMemo } from "react";
import { useCustomize } from "@/components/docs/customize/customize-context";
import { CustomizePanel } from "@/components/docs/customize/customize-panel";
import { jsx, prop, snippet } from "@/components/docs/customize/snippet";
import type { CustomizeControl } from "@/components/docs/customize/types";
import { buildLineChartDemoData } from "@/components/docs/line-chart-demo-data";

const chartData = buildLineChartDemoData();

const DEFAULTS = {
  projections: "both",
  horizonPoints: 6,
  strokeStyle: "gradient",
  curveKind: "bezier",
  dash: "1,4",
  strokeWidth: 2,
  showEndMarker: true,
  showEndLabel: false,
  areaFill: "none",
  showTarget: false,
  showGuides: false,
};

type Values = typeof DEFAULTS;

const TARGET = 250;

/** Colours from `ProjectionLineDemo`: a green target run and a coral trend. */
const TARGET_COLORS = {
  stroke: "var(--chart-3)",
  gradientStart: "oklch(0.979 0.037 110.273)",
  gradientEnd: "oklch(0.59 0.17 166.38)",
};
const AUTO_COLORS = {
  stroke: "oklch(0.926 0.128 32.86 / 0.73)",
  gradientStart: "oklch(0.926 0.128 16.866 / 0.73)",
  gradientEnd: "oklch(0.849 0.232 16.498)",
};

function sharedProps(values: Values) {
  const gradient = values.strokeStyle === "gradient";
  return {
    strokeStyle: values.strokeStyle as ProjectionStrokeStyle,
    curveKind: values.curveKind as ProjectionCurveKind,
    strokeDasharray: values.dash,
    strokeWidth: values.strokeWidth,
    showEndMarker: values.showEndMarker,
    showEndLabel: values.showEndLabel,
    areaFill: values.areaFill as ProjectionAreaFill,
    showGuides: values.showGuides,
    gradient,
  };
}

function colorProps(colors: typeof TARGET_COLORS, gradient: boolean) {
  return gradient
    ? colors
    : {
        stroke: colors.stroke,
        gradientStart: undefined,
        gradientEnd: undefined,
      };
}

export function ProjectionLineCustomizePreview() {
  const { values, replay } = useCustomize(DEFAULTS);
  const { horizonPoints } = values;
  const paths = useMemo(
    () => ({
      target: buildProjectionPath({
        sourceData: chartData,
        seriesKey: "value",
        mode: "target",
        pathDensity: "endpoints",
        horizonPoints,
        endValue: 301,
      }),
      auto: buildProjectionPath({
        sourceData: chartData,
        seriesKey: "value",
        mode: "auto",
        autoMethod: "lastSegment",
        pathDensity: "endpoints",
        horizonPoints,
      }),
    }),
    [horizonPoints]
  );
  const { gradient, ...shared } = sharedProps(values);
  const showTargetRun = values.projections !== "auto";
  const showAutoRun = values.projections !== "target";
  return (
    <div className="w-full">
      <LineChart data={chartData} key={replay}>
        <Grid horizontal />
        <Line dataKey="value" stroke="var(--chart-1)" strokeWidth={2} />
        <LineSeriesTerminalMarker
          dataKey="value"
          ringGap={6}
          stroke="var(--chart-1)"
        />
        {showTargetRun ? (
          <ProjectionLine
            {...shared}
            {...colorProps(TARGET_COLORS, gradient)}
            data={paths.target}
            target={values.showTarget ? TARGET : undefined}
          />
        ) : null}
        {showAutoRun ? (
          <ProjectionLine
            {...shared}
            {...colorProps(AUTO_COLORS, gradient)}
            data={paths.auto}
            target={values.showTarget && !showTargetRun ? TARGET : undefined}
          />
        ) : null}
        <XAxis />
        <ChartTooltip />
      </LineChart>
    </div>
  );
}

function projectionJsx(
  values: Values,
  path: string,
  colors: typeof TARGET_COLORS,
  withTarget: boolean
) {
  const { gradient, ...p } = sharedProps(values);
  const c = colorProps(colors, gradient);
  return jsx("ProjectionLine", [
    `data={${path}}`,
    prop("stroke", c.stroke, "var(--chart-3)"),
    prop("strokeStyle", p.strokeStyle, "solid"),
    prop("gradientStart", c.gradientStart),
    prop("gradientEnd", c.gradientEnd),
    prop("curveKind", p.curveKind, "linear"),
    prop("strokeDasharray", p.strokeDasharray, "6,4"),
    prop("strokeWidth", p.strokeWidth, 2),
    prop("showEndMarker", p.showEndMarker, true),
    prop("showEndLabel", p.showEndLabel, false),
    prop("areaFill", p.areaFill, "none"),
    withTarget ? `target={${TARGET}}` : null,
    prop("showGuides", p.showGuides, false),
  ]);
}

function projectionSnippet(values: Values) {
  const showTargetRun = values.projections !== "auto";
  const showAutoRun = values.projections !== "target";
  const builders = [
    showTargetRun &&
      `const targetPath = buildProjectionPath({
  sourceData: data,
  seriesKey: "value",
  mode: "target",
  pathDensity: "endpoints",
  horizonPoints: ${values.horizonPoints},
  endValue: 301,
});`,
    showAutoRun &&
      `const trendPath = buildProjectionPath({
  sourceData: data,
  seriesKey: "value",
  mode: "auto",
  autoMethod: "lastSegment",
  pathDensity: "endpoints",
  horizonPoints: ${values.horizonPoints},
});`,
  ].filter(Boolean);
  const body = jsx(
    "LineChart",
    ["data={data}"],
    [
      "<Grid horizontal />",
      '<Line dataKey="value" stroke="var(--chart-1)" strokeWidth={2} />',
      '<LineSeriesTerminalMarker dataKey="value" ringGap={6} stroke="var(--chart-1)" />',
      showTargetRun &&
        projectionJsx(values, "targetPath", TARGET_COLORS, values.showTarget),
      showAutoRun &&
        projectionJsx(
          values,
          "trendPath",
          AUTO_COLORS,
          values.showTarget && !showTargetRun
        ),
      "<XAxis />",
      "<ChartTooltip />",
    ]
  );
  return snippet(
    [
      "buildProjectionPath",
      "LineChart",
      "Grid",
      "Line",
      "LineSeriesTerminalMarker",
      "ProjectionLine",
      "XAxis",
      "ChartTooltip",
    ],
    `${builders.join("\n\n")}\n\n${body}`
  );
}

const CONTROLS: CustomizeControl[] = [
  {
    type: "segmented",
    key: "projections",
    label: "Projections",
    options: [
      { value: "both", label: "Both" },
      { value: "target", label: "Target" },
      { value: "auto", label: "Trend" },
    ],
  },
  {
    type: "slider",
    key: "horizonPoints",
    label: "Horizon",
    min: 2,
    max: 12,
    step: 1,
    suffix: " pts",
  },
  {
    type: "segmented",
    key: "strokeStyle",
    label: "Stroke",
    options: [
      { value: "gradient", label: "Gradient" },
      { value: "solid", label: "Solid" },
    ],
  },
  {
    type: "segmented",
    key: "curveKind",
    label: "Curve",
    options: [
      { value: "bezier", label: "Bezier" },
      { value: "linear", label: "Linear" },
    ],
  },
  {
    type: "segmented",
    key: "dash",
    label: "Dash",
    options: [
      { value: "1,4", label: "Dotted" },
      { value: "6,4", label: "Dashed" },
      { value: "none", label: "Solid" },
    ],
  },
  {
    type: "slider",
    key: "strokeWidth",
    label: "Width",
    min: 1,
    max: 5,
    step: 0.5,
    suffix: "px",
  },
  {
    type: "segmented",
    key: "areaFill",
    label: "Area fill",
    options: [
      { value: "none", label: "None" },
      { value: "solid", label: "Solid" },
      { value: "gradient", label: "Gradient" },
      { value: "pattern", label: "Pattern" },
    ],
  },
  { type: "toggle", key: "showEndMarker", label: "End marker" },
  { type: "toggle", key: "showEndLabel", label: "End label" },
  { type: "toggle", key: "showTarget", label: `Target line (${TARGET})` },
  { type: "toggle", key: "showGuides", label: "Guides" },
];

export function ProjectionLineCustomize() {
  return (
    <CustomizePanel
      code={projectionSnippet}
      controls={CONTROLS}
      defaults={DEFAULTS}
    />
  );
}

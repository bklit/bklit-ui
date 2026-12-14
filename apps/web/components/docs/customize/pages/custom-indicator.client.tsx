"use client";

import {
  Bar,
  BarChart,
  BarXAxis,
  ChartTooltip,
  Grid,
  LinearGradient,
  PatternPreset,
  type PatternPresetId,
  useChart,
} from "@bklitui/ui/charts";
import { motion, useSpring } from "motion/react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  CHART_COLOR_OPTIONS,
  chartColorControl,
} from "@/components/docs/customize/color-options";
import { useCustomize } from "@/components/docs/customize/customize-context";
import { CustomizePanel } from "@/components/docs/customize/customize-panel";
import { patternControl } from "@/components/docs/customize/pattern-options";
import { jsx, prop, snippet } from "@/components/docs/customize/snippet";
import type { CustomizeControl } from "@/components/docs/customize/types";

const chartData = [
  { month: "Jan", revenue: 12_000, cost: 8000 },
  { month: "Feb", revenue: 15_500, cost: 10_200 },
  { month: "Mar", revenue: 11_000, cost: 7500 },
  { month: "Apr", revenue: 18_500, cost: 12_000 },
  { month: "May", revenue: 16_800, cost: 11_500 },
  { month: "Jun", revenue: 21_200, cost: 14_000 },
];

const DATA_KEYS = ["revenue", "cost"] as const;

const DEFAULTS = {
  indicatorColor: "var(--chart-indicator-color)",
  indicatorHeight: 2,
  stiffness: 300,
  damping: 30,
  revenueFill: "gradient",
  costPattern: "diagonal-up",
  patternStrokeWidth: 1.5,
  showCrosshair: false,
  showDots: false,
};

type Values = typeof DEFAULTS;

/** Hand-written: the indicator is page code, so Studio has no layer for it. */
const CONTROLS: CustomizeControl[] = [
  chartColorControl("indicatorColor", "Indicator colour", [
    {
      value: "var(--chart-indicator-color)",
      label: "Indicator",
      colors: ["var(--chart-indicator-color)"],
    },
    ...CHART_COLOR_OPTIONS,
  ]),
  {
    type: "slider",
    key: "indicatorHeight",
    label: "Indicator height",
    min: 1,
    max: 8,
    step: 1,
    suffix: "px",
  },
  {
    type: "slider",
    key: "stiffness",
    label: "Spring stiffness",
    min: 50,
    max: 800,
    step: 10,
  },
  {
    type: "slider",
    key: "damping",
    label: "Spring damping",
    min: 5,
    max: 60,
    step: 1,
  },
  {
    type: "segmented",
    key: "revenueFill",
    label: "Revenue fill",
    options: [
      { value: "gradient", label: "Gradient" },
      { value: "solid", label: "Solid" },
    ],
  },
  patternControl("costPattern", "Cost pattern"),
  {
    type: "slider",
    key: "patternStrokeWidth",
    label: "Pattern stroke",
    min: 0.5,
    max: 3,
    step: 0.25,
    decimals: 2,
  },
  { type: "toggle", key: "showCrosshair", label: "Crosshair" },
  { type: "toggle", key: "showDots", label: "Hover dots" },
];

interface IndicatorStyle {
  color: string;
  height: number;
  stiffness: number;
  damping: number;
}

function AnimatedBarLine({
  barX,
  barTopY,
  barBottomY,
  width,
  isHovered,
  style,
}: {
  barX: number;
  barTopY: number;
  barBottomY: number;
  width: number;
  isHovered: boolean;
  style: IndicatorStyle;
}) {
  const spring = { stiffness: style.stiffness, damping: style.damping };
  const animatedY = useSpring(barBottomY, spring);
  const animatedOpacity = useSpring(0, spring);

  useEffect(() => {
    animatedY.set(isHovered ? barTopY : barBottomY);
    animatedOpacity.set(isHovered ? 1 : 0);
  }, [isHovered, barTopY, barBottomY, animatedY, animatedOpacity]);

  return (
    <motion.rect
      fill={style.color}
      height={style.height}
      style={{ opacity: animatedOpacity, y: animatedY }}
      width={width}
      x={barX}
    />
  );
}

function BarHorizontalLineIndicator({ style }: { style: IndicatorStyle }) {
  const {
    barScale,
    bandWidth,
    innerHeight,
    margin,
    containerRef,
    hoveredBarIndex,
    yScale,
  } = useChart();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  const container = containerRef.current;
  if (!(mounted && container && bandWidth && barScale)) {
    return null;
  }
  const barWidth = bandWidth / DATA_KEYS.length;

  return createPortal(
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-50"
      height="100%"
      width="100%"
    >
      <g transform={`translate(${margin.left},${margin.top})`}>
        {chartData.map((d, i) =>
          DATA_KEYS.map((dataKey, barIndex) => (
            <AnimatedBarLine
              barBottomY={innerHeight}
              barTopY={yScale(d[dataKey]) ?? innerHeight}
              barX={(barScale(d.month) ?? 0) + barIndex * barWidth}
              isHovered={hoveredBarIndex === i}
              // Springs read their config once: remount when it changes.
              key={`${d.month}-${dataKey}-${style.stiffness}-${style.damping}`}
              style={style}
              width={barWidth}
            />
          ))
        )}
      </g>
    </svg>,
    container
  );
}

export function CustomIndicatorCustomizePreview() {
  const { values, replay } = useCustomize(DEFAULTS);
  const style: IndicatorStyle = {
    color: values.indicatorColor,
    height: values.indicatorHeight,
    stiffness: values.stiffness,
    damping: values.damping,
  };
  return (
    <div className="w-full">
      <BarChart barGap={0} data={chartData} key={replay} xDataKey="month">
        <LinearGradient
          from="var(--chart-3)"
          id="customIndicatorGradient"
          to="transparent"
        />
        <PatternPreset
          color="var(--chart-4)"
          id="diagonalPattern"
          preset={values.costPattern as PatternPresetId}
          strokeWidth={values.patternStrokeWidth}
        />
        <Grid horizontal />
        <Bar
          dataKey="revenue"
          fill={
            values.revenueFill === "gradient"
              ? "url(#customIndicatorGradient)"
              : "var(--chart-3)"
          }
          groupGap={0}
          lineCap="butt"
          stroke="var(--chart-3)"
        />
        <Bar
          dataKey="cost"
          fill="url(#diagonalPattern)"
          groupGap={0}
          lineCap="butt"
          stroke="var(--chart-4)"
        />
        <BarXAxis />
        <ChartTooltip
          showCrosshair={values.showCrosshair}
          showDots={values.showDots}
        />
        <BarHorizontalLineIndicator style={style} />
      </BarChart>
    </div>
  );
}

function customIndicatorSnippet(values: Values) {
  const gradient = values.revenueFill === "gradient";
  const indicator = jsx("BarHorizontalLineIndicator", [
    "data={data}",
    'dataKeys={["revenue", "cost"]}',
    prop("color", values.indicatorColor, DEFAULTS.indicatorColor),
    prop("height", values.indicatorHeight, 2),
    prop("stiffness", values.stiffness, 300),
    prop("damping", values.damping, 30),
  ]);
  const body = jsx(
    "BarChart",
    ["barGap={0}", "data={data}", 'xDataKey="month"'],
    [
      gradient &&
        '<LinearGradient id="gradient" from="var(--chart-3)" to="transparent" />',
      jsx("PatternPreset", [
        'id="diagonalPattern"',
        prop("preset", values.costPattern, "diagonal-up"),
        'color="var(--chart-4)"',
        prop("strokeWidth", values.patternStrokeWidth, 1),
      ]),
      "<Grid horizontal />",
      jsx("Bar", [
        'dataKey="revenue"',
        prop("fill", gradient ? "url(#gradient)" : "var(--chart-3)"),
        'stroke="var(--chart-3)"',
      ]),
      '<Bar dataKey="cost" fill="url(#diagonalPattern)" stroke="var(--chart-4)" />',
      "<BarXAxis />",
      jsx("ChartTooltip", [
        prop("showCrosshair", values.showCrosshair, true),
        prop("showDots", values.showDots, true),
      ]),
      "{/* Built in the steps below; color/height/spring are its own props */}",
      indicator,
    ]
  );
  return snippet(
    [
      "BarChart",
      gradient && "LinearGradient",
      "PatternPreset",
      "Grid",
      "Bar",
      "BarXAxis",
      "ChartTooltip",
    ],
    body
  );
}

export function CustomIndicatorCustomize() {
  return (
    <CustomizePanel
      code={customIndicatorSnippet}
      controls={CONTROLS}
      defaults={DEFAULTS}
    />
  );
}

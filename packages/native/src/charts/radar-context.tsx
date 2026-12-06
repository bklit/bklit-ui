import type { SkFont } from "@shopify/react-native-skia";
import { createContext, useContext } from "react";
import type { SharedValue } from "react-native-reanimated";
import type { ChartTheme } from "./theme";

export interface RadarMetric {
  /** Unique key for the metric. */
  key: string;
  /** Axis label. */
  label: string;
}

export interface RadarData {
  /** Series label (tooltip row). */
  label: string;
  /** Series colour. Default: chart-1 … chart-5. */
  color?: string;
  /** Metric values by key, 0 → `maxValue` (default 100). */
  values: Record<string, number>;
}

export interface RadarFonts {
  label: SkFont;
  level: SkFont;
  tooltip: SkFont;
  tooltipStrong: SkFont;
}

export interface RadarContextValue {
  data: RadarData[];
  metrics: RadarMetric[];
  /** Canvas side in px (the chart is square). */
  size: number;
  /** Outer grid radius in px. */
  radius: number;
  cx: number;
  cy: number;
  levels: number;
  maxValue: number;
  /** Enter animations on (false under Reduce Motion). */
  animate: boolean;
  enterDurationMs: number;
  staggerScale: number;
  theme: ChartTheme;
  fonts: RadarFonts;
  /** Series colour: `data[i].color`, else the chart palette. */
  getColor: (index: number) => string;
  /** Angle of metric `i` in radians; the first axis points up. */
  getAngle: (metricIndex: number) => number;
  /** Canvas position of `value` on metric `i`. */
  getPointPosition: (
    metricIndex: number,
    value: number
  ) => { x: number; y: number };

  /** Series under the finger, -1 when idle. */
  activeIndex: SharedValue<number>;
  /** Axis nearest the finger, -1 when idle. */
  activeMetric: SharedValue<number>;
  /** 0 → 1 touch highlight (eased). */
  touchOpacity: SharedValue<number>;
}

export const RadarContext = createContext<RadarContextValue | null>(null);

export function useRadar(): RadarContextValue {
  const ctx = useContext(RadarContext);
  if (!ctx) {
    throw new Error("Radar components must be rendered inside <RadarChart>.");
  }
  return ctx;
}

/** `--chart-4`, resolved: oklch(0.56 0.021 213.5). */
const CHART_4 = "#687b85";

/** Native `--chart-1` … `--chart-5` for the current theme. */
export function radarPalette(theme: ChartTheme): string[] {
  return [
    theme.linePrimary,
    theme.lineSecondary,
    theme.chart3,
    CHART_4,
    theme.chart5,
  ];
}

/** Web animation.ts grid timings. */
export const GRID_RING_STAGGER_MS = 80;
export const GRID_RING_SPRING = { stiffness: 100, damping: 15, mass: 1 };
export const GRID_SPOKE_STAGGER_MS = 50;
export const GRID_SPOKE_SPRING = { stiffness: 80, damping: 15, mass: 1 };
export const GRID_VALUE_LABEL_STAGGER_MS = 60;
export const GRID_ANGLE_LABEL_STAGGER_MS = 80;
export const GRID_ANGLE_LABEL_FADE_MS = 500;

/** Labels start once half the grid rings have started. */
export function gridLabelDelay(levels: number, ringStagger: number) {
  return levels * ringStagger * 0.5;
}

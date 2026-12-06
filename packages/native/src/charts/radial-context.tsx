import type { SkFont } from "@shopify/react-native-skia";
import { createContext, useContext } from "react";
import type { SharedValue } from "react-native-reanimated";
import type { RadialLayout } from "./radial-geometry";
import type { ChartTheme } from "./theme";

export interface RadialSeries {
  /** Datum key holding this series' value for a bin. */
  dataKey: string;
  /** Centre / tooltip label. Default: `dataKey`. */
  label?: string;
  /** Default: the chart palette slot for the series index. */
  color?: string;
  /** Base opacity of the series' marks. Default: 1. */
  opacity?: number;
  /**
   * Dot bars: opacity at the band base, ramping to full over the inner rows
   * (`RadialDotBar rampExtent`). Default: 1 (no ramp).
   */
  rampFrom?: number;
  /** Tint the legend value and dot-bar annotations with this series. */
  emphasize?: boolean;
}

export interface ResolvedRadialSeries {
  dataKey: string;
  label: string;
  color: string;
  opacity: number;
  rampFrom: number;
  emphasize: boolean;
}

/**
 * What the angle encodes.
 * - `clock`: bins of a day; the axis labels 00 / 06 / 12 / 18.
 * - `band`: categories; the axis labels every bin with `datum[xDataKey]`.
 * - `time`: `datum[xDataKey]` is a Date / timestamp; labels show "HH:MM".
 */
export type RadialAngleType = "clock" | "band" | "time";

/**
 * - `radial`: bins around the angle, values outward (bars, dots, areas).
 * - `angular`: one ring per bin, values along the arc (`RadialRingBar`).
 */
export type RadialOrientation = "radial" | "angular";

/**
 * Shared value scale: a number for the band top, `"auto"` for the largest
 * single value, `"stacked"` for the largest per-bin sum.
 */
export type RadialMaxValue = number | "auto" | "stacked";

export interface RadialFonts {
  label: SkFont;
  tick: SkFont;
  centerValue: SkFont;
  centerLabel: SkFont;
  /** Centre delta line ("+519"). */
  centerDelta: SkFont;
  /** Monospace callouts (dot-bar annotations, clock labels). */
  mono: SkFont;
  legend: SkFont;
  legendStrong: SkFont;
}

export interface RadialContextValue {
  data: Record<string, unknown>[];
  xDataKey: string;
  series: ResolvedRadialSeries[];
  binCount: number;
  /** Canvas size in px. */
  width: number;
  height: number;
  /** Chart centre in canvas px. */
  cx: number;
  cy: number;
  /** Chart radius; every layout fraction is relative to it. */
  radius: number;
  layout: RadialLayout;
  centerRadius: number;
  /** Value band base / top in px. */
  innerRadius: number;
  outerRadius: number;
  /** Arc in radians, 0 = 12 o'clock, clockwise. */
  startAngle: number;
  endAngle: number;
  isFullCircle: boolean;
  /** Signed angular width of one bin. */
  binWidth: number;
  /** Centre angle per bin. */
  binAngles: number[];
  /** Start angle of bin `i` (`binStartAngle(binCount)` is the arc end). */
  binStartAngle: (index: number) => number;
  angleType: RadialAngleType;
  /** Label per bin (`datum[xDataKey]` as text). */
  binLabels: string[];
  /** Value domain mapped to [innerRadius, outerRadius]. */
  minValue: number;
  maxValue: number;
  /** Value → radius in px (`scaleRadial`, clamped). */
  valueToRadius: (value: number) => number;
  /** Per-series sums over every non-future bin. */
  totals: Record<string, number>;
  /** Clock "now" tracking on: bins after `nowIndex` are future bins. */
  trackNow: boolean;
  /** Last bin with data (or the `nowIndex` prop). */
  nowIndex: number;
  /** Bins where no series has a value (the rest of the day). */
  futureBins: boolean[];
  orientation: RadialOrientation;
  /** `angular`: value → angle along the arc (clamped). */
  valueToAngle: (value: number) => number;
  /** `angular`: radii of bin `index`'s ring. */
  ringBand: (index: number) => { inner: number; outer: number };
  /** Top of the legend strip under the plot (canvas px), when one is drawn. */
  legendTop: number;
  legendHeight: number;
  theme: ChartTheme;
  fonts: RadialFonts;
  /** Enter animations on (false under Reduce Motion). */
  animate: boolean;
  animationDuration: number;
  reducedMotion: boolean;

  /** Bin under the finger, -1 when idle. */
  activeIndex: SharedValue<number>;
  /** 0 → 1 while touching (eased). */
  touchOpacity: SharedValue<number>;
  /** Crosshair angle in radians, springs to the active bin (may pass TAU). */
  crosshairAngle: SharedValue<number>;
  /** Series isolated by pressing a legend item, -1 when none. */
  activeSeries: SharedValue<number>;
}

export const RadialContext = createContext<RadialContextValue | null>(null);

export function useRadialChart(): RadialContextValue {
  const ctx = useContext(RadialContext);
  if (!ctx) {
    throw new Error("Radial components must be rendered inside <RadialChart>.");
  }
  return ctx;
}

/** Finite number at `datum[key]`, else null. */
export function radialNumberAt(
  datum: Record<string, unknown> | undefined | null,
  key: string
): number | null {
  const value = datum?.[key];
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

/** Web `RADIAL_CROSSHAIR_SPRING`, mass 1 like Motion. */
export const RADIAL_CROSSHAIR_SPRING = { stiffness: 420, damping: 42, mass: 1 };
/** Web hover-dot spring. */
export const RADIAL_DOT_SPRING = { stiffness: 240, damping: 24, mass: 1 };
/** Web `opacity 0.15s` on bin dimming. */
export const RADIAL_DIM_MS = 150;

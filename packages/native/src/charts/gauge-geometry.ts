import { Skia, type SkPath } from "@shopify/react-native-skia";

/**
 * Gauge geometry ported from web `gauge.tsx` / `notch-gauge-shared.ts`.
 * Angles are degrees, 0 = 3 o'clock, clockwise (SVG and Skia agree).
 */

export const DEFAULT_ACTIVE_GRADIENT: readonly [string, string] = [
  "#bef264",
  "#10b981",
];
export const DEFAULT_ACTIVE_FILL_OPACITY = 1;
export const DEFAULT_INACTIVE_FILL_OPACITY = 0.8;
export const DEFAULT_LINEAR_GAUGE_HEIGHT = 24;
/** Web `ZONE_BAND_WIDTH`: zone band stroke as a fraction of size. */
export const ZONE_BAND_WIDTH = 0.014;

export interface GaugeZone {
  /** Start of the zone, 0–100. */
  from: number;
  /** End of the zone, 0–100. */
  to: number;
  color: string;
}

/** `band`: thin arc ringing the track. `fill`: the fill takes the zone colour. */
export type GaugeZoneDisplay = "band" | "fill" | "both";

export type GaugeArcStyle = "notches" | "solid" | "none";

export interface GaugeProgressRingOptions {
  /** Default: theme primary. */
  color?: string;
  /** Default: theme muted. */
  trackColor?: string;
  /** Default: 0.35. */
  trackOpacity?: number;
  /** Stroke width as a fraction of size. Default: 0.01. */
  width?: number;
  /** Gap from the track as a fraction of size. Default: 0.022. */
  gap?: number;
}

export interface GaugeRulerLabelOptions {
  /** `"majors"` labels every major tick; `"ends"` only the first and last. */
  show?: "majors" | "ends";
  min?: number;
  max?: number;
  format?: (value: number) => string;
  color?: string;
}

export interface GaugeRulerOptions {
  /** `inside` (default) sits within the track; `outside` rings it. */
  position?: "inside" | "outside";
  /** Intervals along the sweep (ticks = intervals + 1). Default: 50. */
  ticks?: number;
  /** Every Nth tick is major. Default: 5. */
  majorEvery?: number;
  color?: string;
  /** Fractions of the gauge size. Defaults: 0.05 / 0.028 / 0.028. */
  majorLength?: number;
  minorLength?: number;
  gap?: number;
  /** Brighten ticks up to the value. Default: true. */
  highlightActive?: boolean;
  labels?: boolean | "majors" | "ends" | GaugeRulerLabelOptions;
}

export type GaugeNeedleVariant = "line" | "gradient" | "triangle" | "polygon";

export interface GaugeNeedleOptions {
  variant?: GaugeNeedleVariant;
  color?: string;
  width?: number;
  /** Fraction of the reach the needle spans. Default: 0.55. */
  length?: number;
  pivot?: boolean;
  tip?: "inner" | "outer" | "edge";
}

export const NEEDLE_DEFAULT_WIDTH: Record<GaugeNeedleVariant, number> = {
  line: 2.5,
  gradient: 4,
  triangle: 10,
  polygon: 8,
};

export function resolveOption<T extends object>(
  value: boolean | T | undefined
): T | null {
  if (!value) {
    return null;
  }
  return value === true ? ({} as T) : value;
}

export function resolveNeedle(
  needle: boolean | GaugeNeedleVariant | GaugeNeedleOptions | undefined
): GaugeNeedleOptions | null {
  if (typeof needle === "string") {
    return { variant: needle };
  }
  return resolveOption(needle);
}

export function resolveRulerLabels(
  labels: GaugeRulerOptions["labels"]
): GaugeRulerLabelOptions | null {
  if (!labels) {
    return null;
  }
  if (labels === true) {
    return { show: "majors" };
  }
  if (typeof labels === "string") {
    return { show: labels };
  }
  return labels;
}

export function rulerFontSize(size: number) {
  return Math.max(9, size * 0.034);
}

function rulerOutsideExtent(options: GaugeRulerOptions, size: number) {
  const { majorLength = 0.05, gap = 0.028 } = options;
  const labels = resolveRulerLabels(options.labels);
  return size * (gap + majorLength) + (labels ? rulerFontSize(size) * 1.8 : 0);
}

export const clamp01 = (v: number) => {
  "worklet";
  return Math.min(1, Math.max(0, v));
};

export function interpolateHex(a: string, b: string, t: number): string {
  const hex = (c: string, i: number) => Number.parseInt(c.slice(i, i + 2), 16);
  const mix = (i: number) =>
    Math.round(hex(a, i) + (hex(b, i) - hex(a, i)) * t)
      .toString(16)
      .padStart(2, "0");
  return `#${mix(1)}${mix(3)}${mix(5)}`;
}

export function zoneColorAt(
  zones: readonly GaugeZone[] | undefined,
  t: number
): string | undefined {
  if (!zones) {
    return;
  }
  const pct = t * 100;
  for (let i = zones.length - 1; i >= 0; i--) {
    const z = zones[i];
    if (z && pct >= z.from && pct <= z.to) {
      return z.color;
    }
  }
}

/** Radii for every arc layer; outside layers claim space and the track shrinks. */
export function computeArcLayout({
  size,
  ruler,
  ring,
  zones,
  zoneDisplay,
  notchLengthPercent,
  arcStyle,
  arcThickness,
  needleTip,
}: {
  size: number;
  ruler: GaugeRulerOptions | null;
  ring: GaugeProgressRingOptions | null;
  zones: readonly GaugeZone[] | undefined;
  zoneDisplay: GaugeZoneDisplay;
  notchLengthPercent: number;
  arcStyle: GaugeArcStyle;
  arcThickness: number;
  needleTip: GaugeNeedleOptions["tip"];
}) {
  const rulerOutside = ruler?.position === "outside";
  const hasZones = zones != null && zones.length > 0;
  const showZoneBand = hasZones && zoneDisplay !== "fill";
  const zoneFill = hasZones && zoneDisplay !== "band" ? zones : undefined;

  const zoneBandExtent = showZoneBand ? size * (0.02 + ZONE_BAND_WIDTH) : 0;
  const ringExtent = ring
    ? size * ((ring.gap ?? 0.022) + (ring.width ?? 0.01))
    : 0;
  const rulerExtent =
    rulerOutside && ruler ? rulerOutsideExtent(ruler, size) : 0;
  const outsideReserve = ringExtent + zoneBandExtent + rulerExtent;
  const outerRadius =
    (outsideReserve > 0 ? size * 0.47 : size * 0.42) - outsideReserve;

  const depthFactor = Math.min(100, Math.max(5, notchLengthPercent)) / 100;
  const notchLength = (outerRadius / 3) * depthFactor;
  const solidThickness = size * arcThickness;
  const trackDepth: Record<GaugeArcStyle, number> = {
    notches: notchLength,
    solid: solidThickness,
    none: 0,
  };
  const innerRadius = outerRadius - trackDepth[arcStyle];
  const ringWidth = size * (ring?.width ?? 0.01);
  const needleReach = {
    inner: innerRadius - size * 0.014,
    outer: outerRadius,
    edge: outerRadius + outsideReserve,
  };

  return {
    outerRadius,
    innerRadius,
    notchLength,
    solidThickness,
    showZoneBand,
    zoneFill,
    rulerOutside,
    ringWidth,
    ringRadius: outerRadius + size * (ring?.gap ?? 0.022) + ringWidth / 2,
    zoneBandRadius:
      outerRadius + ringExtent + size * (0.02 + ZONE_BAND_WIDTH / 2),
    outsideRulerAnchor: outerRadius + ringExtent + zoneBandExtent,
    needleReach: needleReach[needleTip ?? "inner"],
  };
}

export type ArcLayout = ReturnType<typeof computeArcLayout>;

export interface NotchQuad {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  x3: number;
  y3: number;
  x4: number;
  y4: number;
}

/** Quad with rounded corners (web `createNotchPath`). */
export function notchPath(
  q: NotchQuad,
  cornerRadius: number,
  depth: number
): SkPath {
  const { x1, y1, x2, y2, x3, y3, x4, y4 } = q;
  if (cornerRadius <= 0) {
    return (
      Skia.Path.MakeFromSVGString(
        `M ${x1} ${y1} L ${x2} ${y2} L ${x3} ${y3} L ${x4} ${y4} Z`
      ) ?? Skia.PathBuilder.Make().build()
    );
  }
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  const d12 = Math.hypot(x2 - x1, y2 - y1);
  const d23 = Math.hypot(x3 - x2, y3 - y2);
  const d34 = Math.hypot(x4 - x3, y4 - y3);
  const d41 = Math.hypot(x1 - x4, y1 - y4);
  const cr = Math.min(
    cornerRadius,
    depth * 0.48,
    d12 * 0.49,
    d23 * 0.49,
    d34 * 0.49,
    d41 * 0.49
  );
  const r1 = Math.min(cr / d12, 0.49);
  const r2 = Math.min(cr / d23, 0.49);
  const r3 = Math.min(cr / d34, 0.49);
  const r4 = Math.min(cr / d41, 0.49);
  const pt = (ax: number, ay: number, bx: number, by: number, t: number) =>
    `${lerp(ax, bx, t)} ${lerp(ay, by, t)}`;
  const d = [
    `M ${pt(x1, y1, x4, y4, r4)}`,
    `Q ${x1} ${y1} ${pt(x1, y1, x2, y2, r1)}`,
    `L ${pt(x2, y2, x1, y1, r1)}`,
    `Q ${x2} ${y2} ${pt(x2, y2, x3, y3, r2)}`,
    `L ${pt(x3, y3, x2, y2, r2)}`,
    `Q ${x3} ${y3} ${pt(x3, y3, x4, y4, r3)}`,
    `L ${pt(x4, y4, x3, y3, r3)}`,
    `Q ${x4} ${y4} ${pt(x4, y4, x1, y1, r4)}`,
    "Z",
  ].join(" ");
  return Skia.Path.MakeFromSVGString(d) ?? Skia.PathBuilder.Make().build();
}

export function arcNotches({
  cx,
  cy,
  count,
  spacing,
  startAngle,
  endAngle,
  outerRadius,
  innerRadius,
  notchLength,
  uniformWidth,
}: {
  cx: number;
  cy: number;
  count: number;
  spacing: number;
  startAngle: number;
  endAngle: number;
  outerRadius: number;
  innerRadius: number;
  notchLength: number;
  uniformWidth: boolean;
}): NotchQuad[] {
  const total = endAngle - startAngle;
  const notchAngle = count > 0 ? (total * (1 - spacing / 100)) / count : 0;
  const gapAngle = (total * (spacing / 100)) / Math.max(1, count - 1);
  return Array.from({ length: count }, (_, i) => {
    const angle = startAngle + i * (notchAngle + gapAngle) + notchAngle / 2;
    const rad = (angle * Math.PI) / 180;
    const half = (notchAngle * 0.8 * Math.PI) / 180 / 2;
    const x1 = cx + Math.cos(rad - half) * outerRadius;
    const y1 = cy + Math.sin(rad - half) * outerRadius;
    const x2 = cx + Math.cos(rad + half) * outerRadius;
    const y2 = cy + Math.sin(rad + half) * outerRadius;
    if (uniformWidth) {
      const px = Math.cos(rad) * notchLength;
      const py = Math.sin(rad) * notchLength;
      return {
        x1,
        y1,
        x2,
        y2,
        x3: x2 - px,
        y3: y2 - py,
        x4: x1 - px,
        y4: y1 - py,
      };
    }
    return {
      x1,
      y1,
      x2,
      y2,
      x3: cx + Math.cos(rad + half) * innerRadius,
      y3: cy + Math.sin(rad + half) * innerRadius,
      x4: cx + Math.cos(rad - half) * innerRadius,
      y4: cy + Math.sin(rad - half) * innerRadius,
    };
  });
}

export function linearNotches({
  width,
  height,
  count,
  spacing,
  notchLengthPercent,
  notchWidthPercent,
  uniformWidth,
}: {
  width: number;
  height: number;
  count: number;
  spacing: number;
  notchLengthPercent: number;
  notchWidthPercent: number;
  uniformWidth: boolean;
}): { quads: NotchQuad[]; depth: number } {
  const cy = height / 2;
  const depthFactor = Math.min(100, Math.max(5, notchLengthPercent)) / 100;
  const outer = (height / 2) * depthFactor;
  const inner = uniformWidth ? outer : outer * (28 / 42);
  const widthFactor = Math.min(100, Math.max(10, notchWidthPercent)) / 100;
  const slot = count > 0 ? (width * (1 - spacing / 100)) / count : 0;
  const gap = (width * (spacing / 100)) / Math.max(1, count - 1);
  const quads = Array.from({ length: count }, (_, i) => {
    const xc = i * (slot + gap) + slot / 2;
    const half = (slot * widthFactor) / 2;
    const innerHalf = uniformWidth ? half : half * (inner / outer);
    return {
      x1: xc - half,
      y1: cy - outer,
      x2: xc + half,
      y2: cy - outer,
      x3: xc + innerHalf,
      y3: cy + outer,
      x4: xc - innerHalf,
      y4: cy + outer,
    };
  });
  return { quads, depth: outer * 2 };
}

/** Circular arc along `radius` from `startDeg` sweeping `sweepDeg`. */
export function arcPath(
  cx: number,
  cy: number,
  radius: number,
  startDeg: number,
  sweepDeg: number
): SkPath {
  return Skia.PathBuilder.Make()
    .addArc(
      { x: cx - radius, y: cy - radius, width: radius * 2, height: radius * 2 },
      startDeg,
      sweepDeg
    )
    .build();
}

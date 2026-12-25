"use client";

import type { Transition } from "motion/react";
import { domAnimation, LazyMotion, m, useTransform } from "motion/react";
import {
  type CSSProperties,
  type ReactNode,
  type RefObject,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import {
  type ParticleMarkSpec,
  ParticleRevealContext,
  useParticleMark,
} from "./particle-reveal/context";
import { useEnterComplete } from "./use-enter-complete";
import { useMountProgress } from "./use-mount-progress";

// ─── Public types ───────────────────────────────────────────────────

export interface FunnelGradientStop {
  offset: string | number;
  color: string;
}

export interface FunnelStage {
  label: string;
  value: number;
  displayValue?: string;
  /** Override the chart-level color for this segment */
  color?: string;
  /**
   * Apply a linear gradient to this segment.
   * Provide an array of color stops, e.g. `[{ offset: "0%", color: "#8B5CF6" }, { offset: "100%", color: "#3B82F6" }]`.
   * When set, this takes priority over the segment and chart-level `color` for the innermost ring.
   * Outer halo rings use the first stop color as their solid color.
   */
  gradient?: FunnelGradientStop[];
}

export interface FunnelChartProps extends ChartAccessibilityProps {
  data: FunnelStage[];
  orientation?: "horizontal" | "vertical";
  color?: string;
  layers?: number;
  className?: string;
  style?: CSSProperties;
  showPercentage?: boolean;
  showValues?: boolean;
  showLabels?: boolean;
  /** Controlled hover state — index of the hovered segment */
  hoveredIndex?: number | null;
  /** Callback when hover state changes */
  onHoverChange?: (index: number | null) => void;
  formatPercentage?: (pct: number) => string;
  formatValue?: (value: number) => string;
  /** Stagger delay between segments in seconds. Default 0.12 */
  staggerDelay?: number;
  /** Framer Motion transition for segment enter animation */
  enterTransition?: Transition;
  /** Gap between segments in pixels. Default 4 */
  gap?: number;
  /**
   * Render an SVG pattern definition. Receives a unique `id` string per segment
   * and the resolved `color`. Return a `<PatternLines>` (or any pattern)
   * inside an SVG `<defs>`. The component will use `fill="url(#id)"` on the
   * innermost ring while keeping outer halo rings as solid color.
   */
  renderPattern?: (id: string, color: string) => ReactNode;
  /** Edge style for the funnel segments. Default "curved" */
  edges?: "curved" | "straight";
  /**
   * Controls how segment labels (value, percentage, stage name) are arranged.
   * - "spread": Value/percentage/label are spread apart (top/center/bottom for horizontal,
   *   left/center/right for vertical). This is the default.
   * - "grouped": All label items stack together in a tight group.
   *
   * When "grouped", use `labelOrientation` and `labelAlign` for full control.
   */
  labelLayout?: "spread" | "grouped";
  /**
   * Stack direction of the label group. Only applies when `labelLayout="grouped"`.
   * - "vertical": Items stack top-to-bottom. Default for horizontal funnels.
   * - "horizontal": Items stack left-to-right. Default for vertical funnels.
   */
  labelOrientation?: "vertical" | "horizontal";
  /**
   * Where the label group sits within the segment cell.
   * - "center" (default), "start", "end"
   * For horizontal funnel: start=top, end=bottom.
   * For vertical funnel: start=left, end=right.
   */
  labelAlign?: "center" | "start" | "end";
  /** Grid configuration. Pass `true` for default bands + lines, or an object for fine control. */
  grid?:
    | boolean
    | {
        /** Show alternating background bands behind each segment. Default true */
        bands?: boolean;
        /** Color of the background bands. Default "var(--color-muted)" */
        bandColor?: string;
        /** Show grid lines at each gap between segments. Default true */
        lines?: boolean;
        /** Color of the grid lines. Default "var(--chart-grid)" */
        lineColor?: string;
        /** Opacity of the grid lines. Default 1 */
        lineOpacity?: number;
        /** Width of the grid lines in pixels. Default 1 */
        lineWidth?: number;
      };
}

// ─── Defaults ───────────────────────────────────────────────────────

import {
  type ChartAccessibilityProps,
  useChartAccessibility,
  useChartPointAt,
} from "./chart-accessibility";
import { useChartDataOverride } from "./chart-data-override";
import type { ChartText } from "./chart-description";
import { intFmt } from "./chart-formatters";
import { describeFunnel } from "./funnel-description";

const fmtPct = (p: number) => `${Math.round(p)}%`;
const fmtVal = intFmt;

// ─── SVG helpers ────────────────────────────────────────────────────

/**
 * Builds a single segment path for one stage in the funnel.
 * Each segment is a smooth trapezoid-like shape transitioning from
 * the height of the current norm to the next norm.
 */
function hSegmentPath(
  normStart: number,
  normEnd: number,
  segW: number,
  H: number,
  layerScale: number,
  straight = false
) {
  const my = H / 2;
  const h0 = normStart * H * 0.44 * layerScale;
  const h1 = normEnd * H * 0.44 * layerScale;

  if (straight) {
    return `M 0 ${my - h0} L ${segW} ${my - h1} L ${segW} ${my + h1} L 0 ${my + h0} Z`;
  }

  const cx = segW * 0.55;
  const top = `M 0 ${my - h0} C ${cx} ${my - h0}, ${segW - cx} ${my - h1}, ${segW} ${my - h1}`;
  const bot = `L ${segW} ${my + h1} C ${segW - cx} ${my + h1}, ${cx} ${my + h0}, 0 ${my + h0}`;
  return `${top} ${bot} Z`;
}

function vSegmentPath(
  normStart: number,
  normEnd: number,
  segH: number,
  W: number,
  layerScale: number,
  straight = false
) {
  const mx = W / 2;
  const w0 = normStart * W * 0.44 * layerScale;
  const w1 = normEnd * W * 0.44 * layerScale;

  if (straight) {
    return `M ${mx - w0} 0 L ${mx - w1} ${segH} L ${mx + w1} ${segH} L ${mx + w0} 0 Z`;
  }

  const cy = segH * 0.55;
  const left = `M ${mx - w0} 0 C ${mx - w0} ${cy}, ${mx - w1} ${segH - cy}, ${mx - w1} ${segH}`;
  const right = `L ${mx + w1} ${segH} C ${mx + w1} ${segH - cy}, ${mx + w0} ${cy}, ${mx + w0} 0`;
  return `${left} ${right} Z`;
}

/** Size (relative to the outermost) and opacity of each stacked layer, outermost first. */
function segmentLayers(layers: number) {
  return Array.from({ length: layers }, (_, l) => ({
    scale: 1 - (l / layers) * 0.35,
    opacity: 0.18 + (l / (layers - 1 || 1)) * 0.65,
  }));
}

// ─── Particle reveal ────────────────────────────────────────────────

/** Points the curved edge is sampled at to find where a ray leaves it. */
const EDGE_SAMPLES = 24;

/**
 * One edge of the outermost layer, seen from the entry anchor (the middle of
 * the segment's near side): how far along the flow, and how far out from the
 * axis. The other edge mirrors it.
 */
function createSegmentEdge(
  halfStart: number,
  halfEnd: number,
  length: number,
  straight: boolean
) {
  const steps = straight ? 1 : EDGE_SAMPLES;
  const along: number[] = [];
  const half: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const u = 1 - t;
    // The same cubic as `hSegmentPath` / `vSegmentPath`.
    along.push(
      straight
        ? t * length
        : (3 * u * u * t * 0.55 + 3 * u * t * t * 0.45 + t * t * t) * length
    );
    half.push(
      halfStart + (halfEnd - halfStart) * (straight ? t : t * t * (3 * u + t))
    );
  }
  // Steepest ray from the anchor still inside at or beyond each sample.
  const steepest = half.map((h, i) => h / Math.max(along[i] ?? 0, 1e-6));
  for (let i = steps - 1; i >= 0; i--) {
    steepest[i] = Math.max(steepest[i] ?? 0, steepest[i + 1] ?? 0);
  }

  /** Last sample index for which `inside(index)` holds. It must hold up to some index, then stop. */
  const lastWhere = (inside: (index: number) => boolean) => {
    let lo = 0;
    let hi = steps;
    while (lo < hi) {
      const mid = Math.ceil((lo + hi) / 2);
      if (inside(mid)) {
        lo = mid;
      } else {
        hi = mid - 1;
      }
    }
    return lo;
  };

  return {
    /** Smallest entry scale at which the segment, grown from its anchor, covers a point. */
    progressAt: (a: number, out: number) => {
      const slope = out / Math.max(a, 1e-6);
      const i = lastWhere((index) => (steepest[index] ?? 0) >= slope);
      if (i === steps) {
        // Leaves through the far side.
        return a / length;
      }
      // Where the ray from the anchor crosses the edge between samples i and i + 1.
      const a0 = along[i] ?? 0;
      const h0 = half[i] ?? 0;
      const da = (along[i + 1] ?? length) - a0;
      const dh = (half[i + 1] ?? halfEnd) - h0;
      const reach = a0 * dh - h0 * da;
      return reach === 0 ? 1 : (a * dh - out * da) / reach;
    },
    /** Distance from the axis to the edge at a distance along the flow. */
    halfAt: (a: number) => {
      const i = Math.min(
        lastWhere((index) => (along[index] ?? 0) <= a),
        steps - 1
      );
      const a0 = along[i] ?? 0;
      const h0 = half[i] ?? 0;
      const span = (along[i + 1] ?? length) - a0;
      const t = span > 0 ? Math.min(1, Math.max(0, (a - a0) / span)) : 0;
      return h0 + ((half[i + 1] ?? halfEnd) - h0) * t;
    },
  };
}

function stopOffset({ offset }: FunnelGradientStop): number {
  if (typeof offset === "number") {
    return offset;
  }
  return Number.parseFloat(offset) / (offset.endsWith("%") ? 100 : 1);
}

/** Position of `t` along the gradient, 0–1 over evenly spaced stops. */
function gradientPosition(offsets: readonly number[], t: number): number {
  const next = offsets.findIndex((offset) => offset > t);
  if (next === 0 || offsets.length < 2) {
    return 0;
  }
  if (next === -1) {
    return 1;
  }
  const from = offsets[next - 1] ?? 0;
  const to = offsets[next] ?? 1;
  return (next - 1 + (t - from) / (to - from)) / (offsets.length - 1);
}

interface SegmentParticles {
  color: string;
  enterTransition?: Transition;
  frameRef: RefObject<HTMLDivElement | null>;
  gradientStops?: FunnelGradientStop[];
  index: number;
  layers: number;
  /** Size along the flow, and across it. */
  length: number;
  breadth: number;
  normEnd: number;
  normStart: number;
  orientation: "horizontal" | "vertical";
  patterned: boolean;
  staggerDelay: number;
  straight: boolean;
}

function segmentParticleSpec({
  breadth,
  color,
  frameRef,
  gradientStops,
  layers,
  length,
  normEnd,
  normStart,
  orientation,
  patterned,
  straight,
}: SegmentParticles): ParticleMarkSpec {
  const horizontal = orientation === "horizontal";
  const axis = breadth / 2;
  const halfStart = normStart * breadth * 0.44;
  const halfEnd = normEnd * breadth * 0.44;
  const halfMax = Math.max(halfStart, halfEnd);
  const edge = createSegmentEdge(halfStart, halfEnd, length, straight);

  // Opacity with the first n + 1 layers stacked up.
  const stack = segmentLayers(layers);
  let light = 1;
  const stacked = stack.map(({ scale, opacity }, l) => {
    // A pattern leaves about half of the innermost layer open.
    light *= 1 - opacity * (patterned && l === layers - 1 ? 0.5 : 1);
    return { scale, opacity: 1 - light };
  });
  const innerFirst = [...stacked].reverse();
  const innermost = innerFirst[0] ?? { scale: 1, opacity: 1 };

  const alongOf = (x: number, y: number) => (horizontal ? x : y);
  const outOf = (x: number, y: number) => Math.abs((horizontal ? y : x) - axis);
  /** How far out of the axis a point is, as a share of the outermost layer. */
  const shareOf = (x: number, y: number) =>
    outOf(x, y) / Math.max(edge.halfAt(alongOf(x, y)), 1e-6);

  let paint: ParticleMarkSpec["color"] = color;
  if (gradientStops && gradientStops.length > 1 && !patterned) {
    // The layers below the gradient show through it in its first colour.
    const own = (stack.at(-1)?.opacity ?? 1) / innermost.opacity;
    const offsets = gradientStops.map(stopOffset);
    paint = {
      stops: gradientStops.map(
        (stop) =>
          `color-mix(in srgb, ${stop.color} ${(own * 100).toFixed(1)}%, ${color})`
      ),
      at: (x, y) =>
        shareOf(x, y) <= innermost.scale
          ? gradientPosition(offsets, alongOf(x, y) / length)
          : 0,
    };
  }

  const path = horizontal ? hSegmentPath : vSegmentPath;
  return {
    frame: frameRef.current,
    path: path(normStart, normEnd, length, breadth, 1, straight),
    bounds: horizontal
      ? [0, axis - halfMax, length, axis + halfMax]
      : [axis - halfMax, 0, axis + halfMax, length],
    color: paint,
    opacity: (x, y) => {
      const share = shareOf(x, y);
      return (
        (innerFirst.find(({ scale }) => share <= scale) ?? stacked[0])
          ?.opacity ?? 1
      );
    },
    progressAt: (x, y) => edge.progressAt(alongOf(x, y), outOf(x, y)),
    // Particles come from upstream, over the stages that already formed.
    flow: { type: "linear", direction: horizontal ? [-1, 0] : [0, -1] },
  };
}

/** Forms a segment out of particles first, inside `<ParticleReveal>`. Returns the lead. */
function useSegmentParticles(segment: SegmentParticles) {
  return useParticleMark({
    kind: "funnel",
    enabled: true,
    delay: segment.index * segment.staggerDelay,
    transition: segment.enterTransition,
    spec: () => segmentParticleSpec(segment),
  });
}

// ─── Animated Segment ───────────────────────────────────────────────

function HRing({
  d,
  color,
  fill,
  opacity,
  hovered,
  ringIndex,
  totalRings,
}: {
  d: string;
  color: string;
  fill?: string;
  opacity: number;
  hovered: boolean;
  ringIndex: number;
  totalRings: number;
}) {
  const extraScale = 1 + (ringIndex / Math.max(totalRings - 1, 1)) * 0.12;

  return (
    <m.path
      animate={{ scaleY: hovered ? extraScale : 1 }}
      d={d}
      fill={fill ?? color}
      opacity={opacity}
      style={{ transformOrigin: "center center" }}
      transition={{
        type: "spring",
        stiffness: 300 - ringIndex * 60,
        damping: 24 - ringIndex * 3,
      }}
    />
  );
}

function HSegment({
  index,
  normStart,
  normEnd,
  segW,
  fullH,
  color,
  layers,
  staggerDelay,
  enterTransition,
  hovered,
  dimmed,
  renderPattern,
  straight,
  gradientStops,
}: {
  index: number;
  normStart: number;
  normEnd: number;
  segW: number;
  fullH: number;
  color: string;
  layers: number;
  staggerDelay: number;
  enterTransition?: Transition;
  hovered: boolean;
  dimmed: boolean;
  renderPattern?: (id: string, color: string) => ReactNode;
  straight: boolean;
  gradientStops?: FunnelGradientStop[];
}) {
  const patternId = `funnel-h-pattern-${index}`;
  const gradientId = `funnel-h-grad-${index}`;
  const frameRef = useRef<HTMLDivElement>(null);
  const particleLead = useSegmentParticles({
    breadth: fullH,
    color,
    enterTransition,
    frameRef,
    gradientStops,
    index,
    layers,
    length: segW,
    normEnd,
    normStart,
    orientation: "horizontal",
    patterned: renderPattern !== undefined,
    staggerDelay,
    straight,
  });
  const mountProgress = useMountProgress(
    enterTransition,
    index * staggerDelay + particleLead,
    index
  );
  const enterComplete = useEnterComplete(mountProgress);
  const entranceScaleX = useTransform(mountProgress, [0, 1], [0, 1]);
  const entranceScaleY = useTransform(mountProgress, [0, 1], [0, 1]);

  const rings = segmentLayers(layers).map(({ scale, opacity }) => ({
    d: hSegmentPath(normStart, normEnd, segW, fullH, scale, straight),
    opacity,
  }));

  return (
    <m.div
      animate={{ opacity: dimmed ? 0.4 : 1 }}
      className="pointer-events-none relative shrink-0 overflow-visible"
      ref={frameRef}
      style={{
        width: segW,
        height: fullH,
        zIndex: hovered ? 10 : 1,
      }}
      transition={{ opacity: { duration: 0.15 } }}
    >
      {enterComplete ? (
        <div className="absolute inset-0 overflow-visible">
          <svg
            aria-hidden="true"
            className="absolute inset-0 h-full w-full overflow-visible"
            preserveAspectRatio="none"
            role="presentation"
            viewBox={`0 0 ${segW} ${fullH}`}
          >
            <defs>
              {gradientStops && (
                <linearGradient id={gradientId} x1="0" x2="1" y1="0" y2="0">
                  {gradientStops.map((stop) => (
                    <stop
                      key={`${stop.offset}-${stop.color}`}
                      offset={
                        typeof stop.offset === "number"
                          ? `${stop.offset * 100}%`
                          : stop.offset
                      }
                      stopColor={stop.color}
                    />
                  ))}
                </linearGradient>
              )}
              {renderPattern?.(patternId, color)}
            </defs>
            {rings.map((r, i) => {
              const isInnermost = i === rings.length - 1;
              let ringFill: string | undefined;
              if (isInnermost && renderPattern) {
                ringFill = `url(#${patternId})`;
              } else if (isInnermost && gradientStops) {
                ringFill = `url(#${gradientId})`;
              }
              const ringKey = `h-ring-${r.opacity.toFixed(2)}`;
              return (
                <HRing
                  color={color}
                  d={r.d}
                  fill={ringFill}
                  hovered={hovered}
                  key={ringKey}
                  opacity={r.opacity}
                  ringIndex={i}
                  totalRings={layers}
                />
              );
            })}
          </svg>
        </div>
      ) : (
        <m.div
          className="absolute inset-0 overflow-visible"
          style={{
            scaleX: entranceScaleX,
            scaleY: entranceScaleY,
            transformOrigin: "left center",
          }}
        >
          <svg
            aria-hidden="true"
            className="absolute inset-0 h-full w-full overflow-visible"
            preserveAspectRatio="none"
            role="presentation"
            viewBox={`0 0 ${segW} ${fullH}`}
          >
            <defs>
              {gradientStops && (
                <linearGradient id={gradientId} x1="0" x2="1" y1="0" y2="0">
                  {gradientStops.map((stop) => (
                    <stop
                      key={`${stop.offset}-${stop.color}`}
                      offset={
                        typeof stop.offset === "number"
                          ? `${stop.offset * 100}%`
                          : stop.offset
                      }
                      stopColor={stop.color}
                    />
                  ))}
                </linearGradient>
              )}
              {renderPattern?.(patternId, color)}
            </defs>
            {rings.map((r, i) => {
              const isInnermost = i === rings.length - 1;
              let ringFill: string | undefined;
              if (isInnermost && renderPattern) {
                ringFill = `url(#${patternId})`;
              } else if (isInnermost && gradientStops) {
                ringFill = `url(#${gradientId})`;
              }
              const ringKey = `h-ring-${r.opacity.toFixed(2)}`;
              return (
                <HRing
                  color={color}
                  d={r.d}
                  fill={ringFill}
                  hovered={hovered}
                  key={ringKey}
                  opacity={r.opacity}
                  ringIndex={i}
                  totalRings={layers}
                />
              );
            })}
          </svg>
        </m.div>
      )}
    </m.div>
  );
}

function VRing({
  d,
  color,
  fill,
  opacity,
  hovered,
  ringIndex,
  totalRings,
}: {
  d: string;
  color: string;
  fill?: string;
  opacity: number;
  hovered: boolean;
  ringIndex: number;
  totalRings: number;
}) {
  const extraScale = 1 + (ringIndex / Math.max(totalRings - 1, 1)) * 0.12;

  return (
    <m.path
      animate={{ scaleX: hovered ? extraScale : 1 }}
      d={d}
      fill={fill ?? color}
      opacity={opacity}
      style={{ transformOrigin: "center center" }}
      transition={{
        type: "spring",
        stiffness: 300 - ringIndex * 60,
        damping: 24 - ringIndex * 3,
      }}
    />
  );
}

function VSegment({
  index,
  normStart,
  normEnd,
  segH,
  fullW,
  color,
  layers,
  staggerDelay,
  enterTransition,
  hovered,
  dimmed,
  renderPattern,
  straight,
  gradientStops,
}: {
  index: number;
  normStart: number;
  normEnd: number;
  segH: number;
  fullW: number;
  color: string;
  layers: number;
  staggerDelay: number;
  enterTransition?: Transition;
  hovered: boolean;
  dimmed: boolean;
  renderPattern?: (id: string, color: string) => ReactNode;
  straight: boolean;
  gradientStops?: FunnelGradientStop[];
}) {
  const patternId = `funnel-v-pattern-${index}`;
  const gradientId = `funnel-v-grad-${index}`;
  const frameRef = useRef<HTMLDivElement>(null);
  const particleLead = useSegmentParticles({
    breadth: fullW,
    color,
    enterTransition,
    frameRef,
    gradientStops,
    index,
    layers,
    length: segH,
    normEnd,
    normStart,
    orientation: "vertical",
    patterned: renderPattern !== undefined,
    staggerDelay,
    straight,
  });
  const mountProgress = useMountProgress(
    enterTransition,
    index * staggerDelay + particleLead,
    index
  );
  const enterComplete = useEnterComplete(mountProgress);
  const entranceScaleY = useTransform(mountProgress, [0, 1], [0, 1]);
  const entranceScaleX = useTransform(mountProgress, [0, 1], [0, 1]);

  const rings = segmentLayers(layers).map(({ scale, opacity }) => ({
    d: vSegmentPath(normStart, normEnd, segH, fullW, scale, straight),
    opacity,
  }));

  return (
    <m.div
      animate={{ opacity: dimmed ? 0.4 : 1 }}
      className="pointer-events-none relative shrink-0 overflow-visible"
      ref={frameRef}
      style={{
        width: fullW,
        height: segH,
        zIndex: hovered ? 10 : 1,
      }}
      transition={{ opacity: { duration: 0.15 } }}
    >
      {enterComplete ? (
        <div className="absolute inset-0 overflow-visible">
          <svg
            aria-hidden="true"
            className="absolute inset-0 h-full w-full overflow-visible"
            preserveAspectRatio="none"
            role="presentation"
            viewBox={`0 0 ${fullW} ${segH}`}
          >
            <defs>
              {gradientStops && (
                <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
                  {gradientStops.map((stop) => (
                    <stop
                      key={`${stop.offset}-${stop.color}`}
                      offset={
                        typeof stop.offset === "number"
                          ? `${stop.offset * 100}%`
                          : stop.offset
                      }
                      stopColor={stop.color}
                    />
                  ))}
                </linearGradient>
              )}
              {renderPattern?.(patternId, color)}
            </defs>
            {rings.map((r, i) => {
              const isInnermost = i === rings.length - 1;
              let ringFill: string | undefined;
              if (isInnermost && renderPattern) {
                ringFill = `url(#${patternId})`;
              } else if (isInnermost && gradientStops) {
                ringFill = `url(#${gradientId})`;
              }
              const ringKey = `v-ring-${r.opacity.toFixed(2)}`;
              return (
                <VRing
                  color={color}
                  d={r.d}
                  fill={ringFill}
                  hovered={hovered}
                  key={ringKey}
                  opacity={r.opacity}
                  ringIndex={i}
                  totalRings={layers}
                />
              );
            })}
          </svg>
        </div>
      ) : (
        <m.div
          className="absolute inset-0 overflow-visible"
          style={{
            scaleY: entranceScaleY,
            scaleX: entranceScaleX,
            transformOrigin: "center top",
          }}
        >
          <svg
            aria-hidden="true"
            className="absolute inset-0 h-full w-full overflow-visible"
            preserveAspectRatio="none"
            role="presentation"
            viewBox={`0 0 ${fullW} ${segH}`}
          >
            <defs>
              {gradientStops && (
                <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
                  {gradientStops.map((stop) => (
                    <stop
                      key={`${stop.offset}-${stop.color}`}
                      offset={
                        typeof stop.offset === "number"
                          ? `${stop.offset * 100}%`
                          : stop.offset
                      }
                      stopColor={stop.color}
                    />
                  ))}
                </linearGradient>
              )}
              {renderPattern?.(patternId, color)}
            </defs>
            {rings.map((r, i) => {
              const isInnermost = i === rings.length - 1;
              let ringFill: string | undefined;
              if (isInnermost && renderPattern) {
                ringFill = `url(#${patternId})`;
              } else if (isInnermost && gradientStops) {
                ringFill = `url(#${gradientId})`;
              }
              const ringKey = `v-ring-${r.opacity.toFixed(2)}`;
              return (
                <VRing
                  color={color}
                  d={r.d}
                  fill={ringFill}
                  hovered={hovered}
                  key={ringKey}
                  opacity={r.opacity}
                  ringIndex={i}
                  totalRings={layers}
                />
              );
            })}
          </svg>
        </m.div>
      )}
    </m.div>
  );
}

// ─── Label overlay ──────────────────────────────────────────────────

function SegmentLabel({
  stage,
  pct,
  isHorizontal,
  showValues,
  showPercentage,
  showLabels,
  formatPercentage,
  formatValue,
  index,
  staggerDelay,
  layout = "spread",
  orientation,
  align = "center",
}: {
  stage: FunnelStage;
  pct: number;
  isHorizontal: boolean;
  showValues: boolean;
  showPercentage: boolean;
  showLabels: boolean;
  formatPercentage: (p: number) => string;
  formatValue: (v: number) => string;
  index: number;
  staggerDelay: number;
  layout?: "spread" | "grouped";
  orientation?: "vertical" | "horizontal";
  align?: "center" | "start" | "end";
}) {
  const display = stage.displayValue ?? formatValue(stage.value);
  const particleLead =
    useContext(ParticleRevealContext)?.leadFor("funnel") ?? 0;

  const valueEl = showValues && (
    <span className="whitespace-nowrap font-semibold text-foreground text-sm">
      {display}
    </span>
  );
  const pctEl = showPercentage && (
    <span className="rounded-full bg-foreground px-3 py-1 font-bold text-background text-xs shadow-sm">
      {formatPercentage(pct)}
    </span>
  );
  const labelEl = showLabels && (
    <span className="whitespace-nowrap font-medium text-muted-foreground text-xs">
      {stage.label}
    </span>
  );

  // ── Spread layout (default): items pushed to edges with center element ──
  if (layout === "spread") {
    return (
      <m.div
        animate={{ opacity: 1 }}
        className={cn(
          "absolute inset-0 flex",
          isHorizontal ? "flex-col items-center" : "flex-row items-center"
        )}
        initial={{ opacity: 0 }}
        transition={{
          delay: index * staggerDelay + 0.25 + particleLead,
          duration: 0.35,
          ease: "easeOut",
        }}
      >
        {isHorizontal ? (
          <>
            <div className="flex h-[16%] items-end justify-center pb-1">
              {valueEl}
            </div>
            <div className="flex flex-1 items-center justify-center">
              {pctEl}
            </div>
            <div className="flex h-[16%] items-start justify-center pt-1">
              {labelEl}
            </div>
          </>
        ) : (
          <>
            <div className="flex w-[16%] items-center justify-end pr-2">
              {valueEl}
            </div>
            <div className="flex flex-1 items-center justify-center">
              {pctEl}
            </div>
            <div className="flex w-[16%] items-center justify-start pl-2">
              {labelEl}
            </div>
          </>
        )}
      </m.div>
    );
  }

  // ── Grouped layout: items stacked tightly together ──
  const resolvedOrientation =
    orientation ?? (isHorizontal ? "vertical" : "horizontal");
  const isVerticalStack = resolvedOrientation === "vertical";

  // Map align to flexbox alignment on the cross axes
  const justifyMap = {
    start: "justify-start",
    center: "justify-center",
    end: "justify-end",
  } as const;
  const itemsMap = {
    start: "items-start",
    center: "items-center",
    end: "items-end",
  } as const;

  // The outer container uses the chart orientation to position the group,
  // and the inner group uses the label orientation for stacking.
  return (
    <m.div
      animate={{ opacity: 1 }}
      className={cn(
        "absolute inset-0 flex",
        // For horizontal funnel, align controls vertical placement
        // For vertical funnel, align controls horizontal placement
        isHorizontal
          ? cn("flex-col items-center", justifyMap[align])
          : cn("flex-row items-center", justifyMap[align])
      )}
      initial={{ opacity: 0 }}
      style={{
        padding: isHorizontal ? "8% 0" : "0 8%",
      }}
      transition={{
        delay: index * staggerDelay + 0.25 + particleLead,
        duration: 0.35,
        ease: "easeOut",
      }}
    >
      <div
        className={cn(
          "flex gap-1.5",
          isVerticalStack
            ? cn("flex-col", itemsMap[isHorizontal ? "center" : align])
            : cn("flex-row", itemsMap.center)
        )}
      >
        {valueEl}
        {pctEl}
        {labelEl}
      </div>
    </m.div>
  );
}

// ─── Main Component ─────────────────────────────────────────────────

export function FunnelChart({
  data: dataProp,
  orientation = "horizontal",
  color = "var(--chart-1)",
  layers = 3,
  className,
  style,
  showPercentage = true,
  showValues = true,
  showLabels = true,
  hoveredIndex: hoveredIndexProp,
  onHoverChange,
  formatPercentage = fmtPct,
  formatValue = fmtVal,
  staggerDelay = 0.12,
  enterTransition,
  gap = 4,
  renderPattern,
  edges = "curved",
  labelLayout = "spread",
  labelOrientation,
  labelAlign = "center",
  grid: gridProp = false,
  accessibility,
}: FunnelChartProps) {
  const { data } = useChartDataOverride("FunnelChart", {
    data: dataProp,
  });
  const ref = useRef<HTMLDivElement>(null);
  const [sz, setSz] = useState({ w: 0, h: 0 });
  const [internalHoveredIndex, setInternalHoveredIndex] = useState<
    number | null
  >(null);

  const isControlled = hoveredIndexProp !== undefined;
  const hoveredIndex = isControlled ? hoveredIndexProp : internalHoveredIndex;
  const setHoveredIndex = useCallback(
    (index: number | null) => {
      if (isControlled) {
        onHoverChange?.(index);
      } else {
        setInternalHoveredIndex(index);
      }
    },
    [isControlled, onHoverChange]
  );

  const describe = useCallback(
    (text: ChartText) => describeFunnel(data, text),
    [data]
  );
  const a11y = useChartAccessibility({ accessibility, describe, formatValue });
  useChartPointAt(a11y.pointAtRef, setHoveredIndex);

  const measure = useCallback(() => {
    if (!ref.current) {
      return;
    }
    // Layout size, not `getBoundingClientRect`: a CSS-scaled ancestor (the
    // present dialog, zoomed previews) would inflate the drawing past the box.
    const { offsetWidth: w, offsetHeight: h } = ref.current;
    if (w > 0 && h > 0) {
      setSz({ w, h });
    }
  }, []);

  useEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    if (ref.current) {
      ro.observe(ref.current);
    }
    return () => ro.disconnect();
  }, [measure]);

  if (!data.length) {
    return null;
  }

  const first = data[0];
  if (!first) {
    return null;
  }
  const max = first.value;
  const n = data.length;
  const norms = data.map((d) => d.value / max);
  const horiz = orientation === "horizontal";
  const { w: W, h: H } = sz;

  const totalGap = gap * (n - 1);
  const segW = (W - (horiz ? totalGap : 0)) / n;
  const segH = (H - (horiz ? 0 : totalGap)) / n;

  // Resolve grid config
  const gridEnabled = gridProp !== false;
  const gridCfg = typeof gridProp === "object" ? gridProp : {};
  const showBands = gridEnabled && (gridCfg.bands ?? true);
  const bandColor = gridCfg.bandColor ?? "var(--color-muted)";
  const showGridLines = gridEnabled && (gridCfg.lines ?? true);
  const gridLineColor = gridCfg.lineColor ?? "var(--chart-grid)";
  const gridLineOpacity = gridCfg.lineOpacity ?? 1;
  const gridLineWidth = gridCfg.lineWidth ?? 1;

  return (
    <LazyMotion features={domAnimation}>
      <div
        className={cn(
          "relative w-full select-none overflow-visible",
          className
        )}
        {...a11y.rootProps}
        ref={ref}
        style={{
          aspectRatio: horiz ? "2.2 / 1" : "1 / 1.8",
          ...style,
        }}
      >
        {W > 0 && H > 0 && (
          <>
            {/* Grid layer: background bands + grid lines */}
            {gridEnabled && (
              <svg
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full"
                preserveAspectRatio="none"
                role="presentation"
                viewBox={`0 0 ${W} ${H}`}
              >
                {/* Background bands — alternating on even segments */}
                {showBands &&
                  data.map((stage, i) => {
                    if (i % 2 !== 0) {
                      return null;
                    }
                    if (horiz) {
                      const x = (segW + gap) * i;
                      return (
                        <rect
                          fill={bandColor}
                          height={H}
                          key={`band-${stage.label}`}
                          width={segW}
                          x={x}
                          y={0}
                        />
                      );
                    }
                    const y = (segH + gap) * i;
                    return (
                      <rect
                        fill={bandColor}
                        height={segH}
                        key={`band-${stage.label}`}
                        width={W}
                        x={0}
                        y={y}
                      />
                    );
                  })}
              </svg>
            )}

            {/* Segments container — overflow-visible so hover scale is not clipped */}
            <div
              className={cn(
                "absolute inset-0 flex overflow-visible",
                horiz ? "flex-row" : "flex-col"
              )}
              style={{ gap }}
            >
              {data.map((stage, i) => {
                const normStart = norms[i] ?? 0;
                const normEnd = norms[Math.min(i + 1, n - 1)] ?? 0;
                const firstStop = stage.gradient?.[0];
                const segColor = firstStop
                  ? firstStop.color
                  : (stage.color ?? color);

                return horiz ? (
                  <HSegment
                    color={segColor}
                    dimmed={hoveredIndex !== null && hoveredIndex !== i}
                    enterTransition={enterTransition}
                    fullH={H}
                    gradientStops={stage.gradient}
                    hovered={hoveredIndex === i}
                    index={i}
                    key={stage.label}
                    layers={layers}
                    normEnd={normEnd}
                    normStart={normStart}
                    renderPattern={renderPattern}
                    segW={segW}
                    staggerDelay={staggerDelay}
                    straight={edges === "straight"}
                  />
                ) : (
                  <VSegment
                    color={segColor}
                    dimmed={hoveredIndex !== null && hoveredIndex !== i}
                    enterTransition={enterTransition}
                    fullW={W}
                    gradientStops={stage.gradient}
                    hovered={hoveredIndex === i}
                    index={i}
                    key={stage.label}
                    layers={layers}
                    normEnd={normEnd}
                    normStart={normStart}
                    renderPattern={renderPattern}
                    segH={segH}
                    staggerDelay={staggerDelay}
                    straight={edges === "straight"}
                  />
                );
              })}
            </div>

            {/* Grid lines — rendered above segments so they're visible */}
            {gridEnabled && showGridLines && (
              <svg
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full"
                preserveAspectRatio="none"
                role="presentation"
                viewBox={`0 0 ${W} ${H}`}
              >
                {Array.from({ length: n - 1 }, (_, i) => {
                  const idx = i + 1;
                  const gridKey = `grid-${idx}`;
                  if (horiz) {
                    const x = segW * idx + gap * i + gap / 2;
                    return (
                      <line
                        key={gridKey}
                        stroke={gridLineColor}
                        strokeOpacity={gridLineOpacity}
                        strokeWidth={gridLineWidth}
                        x1={x}
                        x2={x}
                        y1={0}
                        y2={H}
                      />
                    );
                  }
                  const y = segH * idx + gap * i + gap / 2;
                  return (
                    <line
                      key={gridKey}
                      stroke={gridLineColor}
                      strokeOpacity={gridLineOpacity}
                      strokeWidth={gridLineWidth}
                      x1={0}
                      x2={W}
                      y1={y}
                      y2={y}
                    />
                  );
                })}
              </svg>
            )}

            {/* Label overlays — one per segment, positioned over each segment cell.
              These are the hover triggers for each segment. */}
            {data.map((stage, i) => {
              const pct = (stage.value / max) * 100;
              const posStyle: CSSProperties = horiz
                ? {
                    left: (segW + gap) * i,
                    width: segW,
                    top: 0,
                    height: H,
                  }
                : {
                    top: (segH + gap) * i,
                    height: segH,
                    left: 0,
                    width: W,
                  };

              const isDimmed = hoveredIndex !== null && hoveredIndex !== i;

              return (
                <m.div
                  animate={{ opacity: isDimmed ? 0.4 : 1 }}
                  // The table has every number a label shows.
                  aria-hidden={a11y.isOn}
                  className="absolute cursor-pointer"
                  key={`lbl-${stage.label}`}
                  onMouseEnter={() => setHoveredIndex(i)}
                  onMouseLeave={() => setHoveredIndex(null)}
                  style={{ ...posStyle, zIndex: 20 }}
                  transition={{ type: "spring", stiffness: 300, damping: 24 }}
                >
                  <SegmentLabel
                    align={labelAlign}
                    formatPercentage={formatPercentage}
                    formatValue={formatValue}
                    index={i}
                    isHorizontal={horiz}
                    layout={labelLayout}
                    orientation={labelOrientation}
                    pct={pct}
                    showLabels={showLabels}
                    showPercentage={showPercentage}
                    showValues={showValues}
                    stage={stage}
                    staggerDelay={staggerDelay}
                  />
                </m.div>
              );
            })}
          </>
        )}
        {a11y.layer}
      </div>
      {a11y.table}
    </LazyMotion>
  );
}

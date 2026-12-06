import { Path } from "@shopify/react-native-skia";
import { useEffect, useMemo, useRef } from "react";
import {
  type SharedValue,
  useAnimatedReaction,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { CHART_EASING, DATA_TWEEN_MS, EASE_IN_OUT } from "./motion";
import {
  RADIAL_DIM_MS,
  radialNumberAt,
  useRadialChart,
} from "./radial-context";
import { wedgePath } from "./radial-geometry";

export interface RadialBarProps {
  /** Angular gap between bars in radians. Default: 18% of a bin. */
  padAngle?: number;
  /** Radial gap in px between stacked segments. Default: 0. */
  stackGap?: number;
  /** Opacity of the other bins while scrubbing. Default: 0.35. */
  fadedOpacity?: number;
  /** Delay between bins in ms. Default: 40% of the duration spread over the bins. */
  staggerDelay?: number;
  /** Morph duration in ms when `data` changes. Default: 500. */
  morphDuration?: number;
}

interface Segment {
  key: string;
  bin: number;
  r0: number;
  r1: number;
  a0: number;
  a1: number;
  color: string;
  opacity: number;
}

/** Stacked bars: one wedge per series per bin, growing outward. */
export function RadialBar({
  padAngle,
  stackGap = 0,
  fadedOpacity = 0.35,
  staggerDelay,
  morphDuration = DATA_TWEEN_MS,
}: RadialBarProps) {
  const {
    data,
    series,
    cx,
    cy,
    innerRadius,
    minValue,
    binWidth,
    binStartAngle,
    valueToRadius,
    animate,
    animationDuration,
    activeIndex,
    touchOpacity,
  } = useRadialChart();

  const segments = useMemo(() => {
    const pad = Math.min(
      Math.abs(binWidth) * 0.9,
      padAngle ?? Math.abs(binWidth) * 0.18
    );
    const half = (pad / 2) * Math.sign(binWidth || 1);
    const out: Segment[] = [];
    data.forEach((d, bin) => {
      let cumulative = minValue;
      series.forEach((s, k) => {
        const v = Math.max(0, radialNumberAt(d, s.dataKey) ?? 0);
        const r0 = valueToRadius(cumulative);
        cumulative += v;
        const r1 = valueToRadius(cumulative);
        out.push({
          key: `${bin}-${s.dataKey}`,
          bin,
          r0: k > 0 && v > 0 ? Math.min(r1, r0 + stackGap) : r0,
          r1,
          a0: binStartAngle(bin) + half,
          a1: binStartAngle(bin + 1) - half,
          color: s.color,
          opacity: s.opacity,
        });
      });
    });
    return out;
  }, [
    data,
    series,
    minValue,
    valueToRadius,
    binWidth,
    binStartAngle,
    padAngle,
    stackGap,
  ]);

  const stagger =
    staggerDelay ??
    (data.length > 1 ? (animationDuration * 0.4) / data.length : 0);

  return (
    <>
      {segments.map((seg) => (
        <Wedge
          activeIndex={activeIndex}
          animate={animate}
          cx={cx}
          cy={cy}
          delay={seg.bin * stagger}
          duration={animationDuration}
          fadedOpacity={fadedOpacity}
          innerRadius={innerRadius}
          key={seg.key}
          morphDuration={morphDuration}
          segment={seg}
          touchOpacity={touchOpacity}
        />
      ))}
    </>
  );
}

function Wedge({
  segment,
  cx,
  cy,
  innerRadius,
  animate,
  delay,
  duration,
  morphDuration,
  fadedOpacity,
  activeIndex,
  touchOpacity,
}: {
  segment: Segment;
  cx: number;
  cy: number;
  innerRadius: number;
  animate: boolean;
  delay: number;
  duration: number;
  morphDuration: number;
  fadedOpacity: number;
  activeIndex: SharedValue<number>;
  touchOpacity: SharedValue<number>;
}) {
  const { bin, color, opacity } = segment;
  const r0 = useSharedValue(segment.r0);
  const r1 = useSharedValue(segment.r1);
  const a0 = useSharedValue(segment.a0);
  const a1 = useSharedValue(segment.a1);
  const base = useSharedValue(innerRadius);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = { duration: morphDuration, easing: CHART_EASING };
    r0.value = withTiming(segment.r0, t);
    r1.value = withTiming(segment.r1, t);
    a0.value = withTiming(segment.a0, t);
    a1.value = withTiming(segment.a1, t);
    base.value = withTiming(innerRadius, t);
  }, [
    segment.r0,
    segment.r1,
    segment.a0,
    segment.a1,
    innerRadius,
    morphDuration,
    r0,
    r1,
    a0,
    a1,
    base,
  ]);

  // Web enter: each bin grows outward from the band base, staggered.
  const progress = useSharedValue(animate ? 0 : 1);
  // Mount only: replays remount the chart.
  useEffect(() => {
    if (!animate) {
      return;
    }
    progress.value = withDelay(
      delay,
      withTiming(1, { duration, easing: CHART_EASING })
    );
  }, []);

  const path = useDerivedValue(() => {
    const p = progress.value;
    const b = base.value;
    return wedgePath(
      cx,
      cy,
      b + (r0.value - b) * p,
      b + (r1.value - b) * p,
      a0.value,
      a1.value
    );
  });

  // Other bins dim while scrubbing.
  const dim = useSharedValue(1);
  useAnimatedReaction(
    () =>
      touchOpacity.value > 0 &&
      activeIndex.value >= 0 &&
      activeIndex.value !== bin
        ? fadedOpacity
        : 1,
    (next, prev) => {
      if (next !== prev) {
        dim.value = withTiming(next, {
          duration: RADIAL_DIM_MS,
          easing: EASE_IN_OUT,
        });
      }
    }
  );
  const wedgeOpacity = useDerivedValue(() => dim.value * opacity);

  return <Path color={color} opacity={wedgeOpacity} path={path} />;
}

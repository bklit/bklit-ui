import { Group, Path, Skia } from "@shopify/react-native-skia";
import { useEffect, useMemo, useRef } from "react";
import {
  type SharedValue,
  useAnimatedReaction,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withTiming,
} from "react-native-reanimated";
import { CHART_EASING } from "./motion";
import {
  RADIAL_DIM_MS,
  radialNumberAt,
  useRadialChart,
} from "./radial-context";

export interface RadialRingBarProps {
  /** Value at the arc end. Default: the chart's value domain. */
  maxValue?: number;
  /** "round" for fully rounded ends, else square. Default: 0 (square). */
  cornerRadius?: number | "round";
  /** Gap between stacked segments in px. Default: 0. */
  segmentGap?: number;
  /** Faint full-arc track behind every ring. Default: true. */
  track?: boolean;
  /** Default: theme foreground. */
  trackColor?: string;
  /** Default: 0.06. */
  trackOpacity?: number;
  /** Opacity of the other rings while one is scrubbed. Default: 0.35. */
  fadedOpacity?: number;
  /** Opacity of other series while a legend item is pressed. Default: 0.2. */
  seriesFadedOpacity?: number;
  /** Morph duration in ms when `data` changes. Default: 500. */
  morphDuration?: number;
}

const SWEEP_MS = 900;
const RING_STAGGER_MS = 70;

/** Skia measures degrees from 3 o'clock; ours start at 12. */
function skiaDegrees(angle: number) {
  "worklet";
  return ((angle - Math.PI / 2) * 180) / Math.PI;
}

/**
 * One ring per bin (`<RadialChart orientation="angular">`), series stacked
 * along the arc. Drag sideways, then in and out, to scrub rings.
 */
export function RadialRingBar({
  maxValue: maxValueProp,
  cornerRadius = 0,
  segmentGap = 0,
  track = true,
  trackColor,
  trackOpacity = 0.06,
  fadedOpacity = 0.35,
  seriesFadedOpacity = 0.2,
  morphDuration = 500,
}: RadialRingBarProps) {
  const {
    data,
    series,
    cx,
    cy,
    startAngle,
    endAngle,
    isFullCircle,
    minValue,
    valueToAngle,
    ringBand,
    theme,
    animate,
    activeIndex,
    touchOpacity,
    activeSeries,
  } = useRadialChart();

  const toAngle = useMemo(() => {
    if (maxValueProp === undefined) {
      return valueToAngle;
    }
    const span = endAngle - startAngle;
    return (v: number) => {
      const t =
        maxValueProp > minValue
          ? (v - minValue) / (maxValueProp - minValue)
          : 0;
      return startAngle + Math.min(1, Math.max(0, t)) * span;
    };
  }, [maxValueProp, valueToAngle, minValue, startAngle, endAngle]);

  const rings = useMemo(
    () =>
      data.map((d, index) => {
        const band = ringBand(index);
        const mid = (band.inner + band.outer) / 2;
        const pad = segmentGap > 0 && mid > 0 ? segmentGap / mid : 0;
        let y0 = 0;
        const segments = series.map((s, seriesIndex) => {
          const value = Math.max(0, radialNumberAt(d, s.dataKey) ?? 0);
          const seg = {
            key: s.dataKey,
            seriesIndex,
            color: s.color,
            opacity: s.opacity,
            a0: toAngle(y0),
            a1: toAngle(y0 + value),
          };
          y0 += value;
          return seg;
        });
        // Gaps only between segments (and at the seam of full circles).
        const shown = segments.filter((s) => Math.abs(s.a1 - s.a0) > 1e-4);
        shown.forEach((s, k) => {
          const dir = Math.sign(s.a1 - s.a0) || 1;
          const padStart = k > 0 || isFullCircle ? pad / 2 : 0;
          const padEnd = k < shown.length - 1 || isFullCircle ? pad / 2 : 0;
          s.a0 += dir * padStart;
          s.a1 -= dir * padEnd;
        });
        return { index, inner: band.inner, outer: band.outer, segments };
      }),
    [data, series, ringBand, segmentGap, toAngle, isFullCircle]
  );

  return (
    <Group>
      {rings.map((ring) => (
        <Group key={ring.index}>
          {track ? (
            <Path
              color={trackColor ?? theme.foreground}
              opacity={trackOpacity}
              path={trackPath(
                cx,
                cy,
                ring.inner,
                ring.outer,
                startAngle,
                endAngle
              )}
              strokeWidth={ring.outer - ring.inner}
              style="stroke"
            />
          ) : null}
          {ring.segments.map((seg) => (
            <RingSegment
              a0={seg.a0}
              a1={seg.a1}
              activeIndex={activeIndex}
              activeSeries={activeSeries}
              animate={animate}
              color={seg.color}
              cx={cx}
              cy={cy}
              delay={ring.index * RING_STAGGER_MS}
              fadedOpacity={fadedOpacity}
              index={ring.index}
              inner={ring.inner}
              key={seg.key}
              morphDuration={morphDuration}
              opacity={seg.opacity}
              outer={ring.outer}
              round={cornerRadius === "round"}
              seriesFadedOpacity={seriesFadedOpacity}
              seriesIndex={seg.seriesIndex}
              touchOpacity={touchOpacity}
            />
          ))}
        </Group>
      ))}
    </Group>
  );
}

function trackPath(
  cx: number,
  cy: number,
  inner: number,
  outer: number,
  a0: number,
  a1: number
) {
  const r = (inner + outer) / 2;
  const b = Skia.PathBuilder.Make();
  if (Math.abs(a1 - a0) >= Math.PI * 2 - 1e-6) {
    b.addCircle(cx, cy, r);
  } else {
    b.addArc(
      { x: cx - r, y: cy - r, width: r * 2, height: r * 2 },
      skiaDegrees(a0),
      ((a1 - a0) * 180) / Math.PI
    );
  }
  return b.build();
}

function RingSegment({
  index,
  seriesIndex,
  cx,
  cy,
  inner,
  outer,
  a0,
  a1,
  color,
  opacity,
  round,
  animate,
  delay,
  morphDuration,
  fadedOpacity,
  seriesFadedOpacity,
  activeIndex,
  touchOpacity,
  activeSeries,
}: {
  index: number;
  seriesIndex: number;
  cx: number;
  cy: number;
  inner: number;
  outer: number;
  a0: number;
  a1: number;
  color: string;
  opacity: number;
  round: boolean;
  animate: boolean;
  delay: number;
  morphDuration: number;
  fadedOpacity: number;
  seriesFadedOpacity: number;
  activeIndex: SharedValue<number>;
  touchOpacity: SharedValue<number>;
  activeSeries: SharedValue<number>;
}) {
  const start = useSharedValue(a0);
  const end = useSharedValue(a1);
  const progress = useSharedValue(animate ? 0 : 1);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      if (animate) {
        progress.value = withDelay(
          delay,
          withTiming(1, { duration: SWEEP_MS, easing: CHART_EASING })
        );
      }
      return;
    }
    const t = { duration: morphDuration, easing: CHART_EASING };
    start.value = withTiming(a0, t);
    end.value = withTiming(a1, t);
  }, [a0, a1, animate, delay, morphDuration, start, end, progress]);

  const thickness = outer - inner;
  const mid = (inner + outer) / 2;
  const path = useDerivedValue(() => {
    const s = start.value;
    const e = s + (end.value - s) * progress.value;
    const b = Skia.PathBuilder.Make();
    if (Math.abs(e - s) < 1e-4) {
      return b.build();
    }
    if (round) {
      // Stroked arc with round caps; caps eat half the thickness per end.
      const cap = thickness / 2 / Math.max(1, mid);
      const dir = Math.sign(e - s);
      const len = Math.max(0, Math.abs(e - s) - cap * 2);
      const from = s + dir * cap;
      b.addArc(
        { x: cx - mid, y: cy - mid, width: mid * 2, height: mid * 2 },
        ((from - Math.PI / 2) * 180) / Math.PI,
        (dir * Math.max(len, 1e-3) * 180) / Math.PI
      );
      return b.build();
    }
    const sweep = ((e - s) * 180) / Math.PI;
    b.arcToOval(
      { x: cx - outer, y: cy - outer, width: outer * 2, height: outer * 2 },
      ((s - Math.PI / 2) * 180) / Math.PI,
      sweep,
      true
    );
    b.arcToOval(
      { x: cx - inner, y: cy - inner, width: inner * 2, height: inner * 2 },
      ((e - Math.PI / 2) * 180) / Math.PI,
      -sweep,
      false
    );
    b.close();
    return b.build();
  });

  // Dim other rings while scrubbing, other series while a legend item is held.
  const dim = useSharedValue(1);
  useAnimatedReaction(
    () => {
      let v = 1;
      if (
        touchOpacity.value > 0 &&
        activeIndex.value >= 0 &&
        activeIndex.value !== index
      ) {
        v = fadedOpacity;
      }
      if (activeSeries.value >= 0 && activeSeries.value !== seriesIndex) {
        v = Math.min(v, seriesFadedOpacity);
      }
      return v;
    },
    (next, prev) => {
      if (next !== prev) {
        dim.value = withTiming(next, { duration: RADIAL_DIM_MS });
      }
    }
  );
  const finalOpacity = useDerivedValue(() => dim.value * opacity);

  return round ? (
    <Path
      color={color}
      opacity={finalOpacity}
      path={path}
      strokeCap="round"
      strokeWidth={thickness}
      style="stroke"
    />
  ) : (
    <Path color={color} opacity={finalOpacity} path={path} />
  );
}

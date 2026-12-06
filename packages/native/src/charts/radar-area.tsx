import { Circle, Group, Path, Skia } from "@shopify/react-native-skia";
import { useEffect, useMemo, useRef } from "react";
import {
  type SharedValue,
  useAnimatedReaction,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { CHART_EASING, DATA_TWEEN_MS, DOT_SPRING, EASE_IN_OUT } from "./motion";
import { GRID_RING_STAGGER_MS, useRadar } from "./radar-context";

export interface RadarAreaProps {
  /** Index of the series in `data`. */
  index: number;
  /** Colour override. Default: series colour. */
  color?: string;
  /** Dots on each vertex. Default: true. */
  showPoints?: boolean;
  /** Outline the polygon. Default: true. */
  showStroke?: boolean;
  /** Default: 0.15 (0.35 while touched, as web hover). */
  fillOpacity?: number;
  activeFillOpacity?: number;
  /** Other series' opacity while one is touched. Default: 0.3. */
  fadedOpacity?: number;
  /** Morph duration in ms when values change. Default: 500. */
  morphDuration?: number;
}

/** Web radar-area: series stagger after the grid, 0.15s apart. */
const SERIES_GAP_MS = 200;
const SERIES_STAGGER_MS = 150;
const DIM_MS = 150;

/**
 * One series polygon. Grows out of the centre after the grid, morphs to new
 * values, and dims / emphasises with touch.
 */
export function RadarArea({
  index,
  color: colorProp,
  showPoints = true,
  showStroke = true,
  fillOpacity = 0.15,
  activeFillOpacity = 0.35,
  fadedOpacity = 0.3,
  morphDuration = DATA_TWEEN_MS,
}: RadarAreaProps) {
  const {
    data,
    metrics,
    levels,
    maxValue,
    radius,
    cx,
    cy,
    getAngle,
    getColor,
    animate,
    enterDurationMs,
    staggerScale,
    theme,
    activeIndex,
  } = useRadar();
  const series = data[index];
  const color = colorProp ?? getColor(index);

  const values = useMemo(
    () => metrics.map((m) => series?.values[m.key] ?? 0),
    [metrics, series]
  );
  const angles = useMemo(
    () => metrics.map((_, i) => getAngle(i)),
    [metrics, getAngle]
  );

  // Enter: after the grid rings, one series after another.
  const factor = enterDurationMs / 1100;
  const delay =
    (levels * GRID_RING_STAGGER_MS * staggerScale * factor + SERIES_GAP_MS) *
      factor +
    index * SERIES_STAGGER_MS * staggerScale * factor;
  const enter = useSharedValue(animate ? 0 : 1);
  // Mount only: replays remount the chart.
  useEffect(() => {
    if (animate) {
      enter.value = withDelay(
        delay,
        withTiming(1, { duration: enterDurationMs, easing: CHART_EASING })
      );
    }
  }, []);

  // Data morph: from the previous values to the new ones.
  const from = useSharedValue(values);
  const to = useSharedValue(values);
  const morph = useSharedValue(1);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    // Start from wherever the morph currently is.
    const m = morph.value;
    from.value = to.value.map(
      (v, i) => (from.value[i] ?? v) + (v - (from.value[i] ?? v)) * m
    );
    to.value = values;
    morph.value = 0;
    morph.value = animate
      ? withTiming(1, { duration: morphDuration, easing: CHART_EASING })
      : 1;
  }, [values, animate, morphDuration, from, to, morph]);

  // Pixel radius per vertex, including the enter scale.
  const radii = useDerivedValue(() => {
    const m = morph.value;
    const e = enter.value;
    return to.value.map((v, i) => {
      const f = from.value[i] ?? v;
      const value = f + (v - f) * m;
      return (Math.max(0, value) / maxValue) * radius * e;
    });
  });

  const path = useDerivedValue(() => {
    const p = Skia.PathBuilder.Make();
    const rs = radii.value;
    for (let i = 0; i < rs.length; i++) {
      const a = angles[i] ?? 0;
      const r = rs[i] ?? 0;
      const x = cx + r * Math.cos(a);
      const y = cy + r * Math.sin(a);
      if (i === 0) {
        p.moveTo(x, y);
      } else {
        p.lineTo(x, y);
      }
    }
    if (rs.length > 0) {
      p.close();
    }
    return p.build();
  });

  // Touch: 1 when this series is touched, `fadedOpacity` when another is.
  const focus = useSharedValue(1);
  const emphasis = useSharedValue(0);
  useAnimatedReaction(
    () => activeIndex.value,
    (active, prev) => {
      if (active === prev) {
        return;
      }
      const timing = { duration: DIM_MS, easing: EASE_IN_OUT };
      focus.value = withTiming(
        active < 0 || active === index ? 1 : fadedOpacity,
        timing
      );
      emphasis.value = withTiming(active === index ? 1 : 0, timing);
    }
  );
  const fillAlpha = useDerivedValue(
    () => fillOpacity + (activeFillOpacity - fillOpacity) * emphasis.value
  );
  const strokeWidth = useDerivedValue(() => 2 + emphasis.value);
  const opacity = useDerivedValue(() =>
    animate ? focus.value * Math.min(1, enter.value * 4) : focus.value
  );

  if (!series) {
    return null;
  }

  return (
    <Group opacity={opacity}>
      <Path color={color} opacity={fillAlpha} path={path} />
      {showStroke ? (
        <Path
          color={color}
          path={path}
          strokeJoin="round"
          strokeWidth={strokeWidth}
          style="stroke"
        />
      ) : null}
      {showPoints
        ? metrics.map((m, i) => (
            <Vertex
              active={activeIndex}
              angle={angles[i] ?? 0}
              color={color}
              cx={cx}
              cy={cy}
              i={i}
              index={index}
              key={m.key}
              radii={radii}
              ring={theme.dotRing}
            />
          ))
        : null}
    </Group>
  );
}

function Vertex({
  radii,
  i,
  angle,
  cx,
  cy,
  color,
  ring,
  index,
  active,
}: {
  radii: SharedValue<number[]>;
  i: number;
  angle: number;
  cx: number;
  cy: number;
  color: string;
  ring: string;
  index: number;
  active: SharedValue<number>;
}) {
  const x = useDerivedValue(() => cx + (radii.value[i] ?? 0) * Math.cos(angle));
  const y = useDerivedValue(() => cy + (radii.value[i] ?? 0) * Math.sin(angle));
  // Web: r 4 → 6 on hover, spring.
  const r = useSharedValue(4);
  useAnimatedReaction(
    () => active.value === index,
    (on, prev) => {
      if (on !== prev) {
        r.value = withSpring(on ? 6 : 4, DOT_SPRING);
      }
    }
  );
  const outer = useDerivedValue(() => r.value + 1);
  return (
    <>
      <Circle color={ring} cx={x} cy={y} r={outer} />
      <Circle color={color} cx={x} cy={y} r={r} />
    </>
  );
}

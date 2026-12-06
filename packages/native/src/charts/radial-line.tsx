import {
  Circle,
  DashPathEffect,
  Group,
  Path,
} from "@shopify/react-native-skia";
import { useEffect, useMemo } from "react";
import {
  type SharedValue,
  useAnimatedReaction,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { CHART_EASING, DATA_TWEEN_MS } from "./motion";
import {
  RADIAL_DOT_SPRING,
  radialNumberAt,
  useRadialChart,
} from "./radial-context";
import { radialCurvePath } from "./radial-geometry";
import { useRadialRadii } from "./radial-motion";
import { withAlpha } from "./theme";

export interface RadialLineProps {
  /** Datum key plotted by this line. */
  dataKey: string;
  /** Default: the series colour, else theme foreground. */
  stroke?: string;
  /** Default: 2. */
  strokeWidth?: number;
  /** Default: the series opacity, else 1. */
  strokeOpacity?: number;
  /** `true` for `[strokeWidth, 3 × strokeWidth]` (web), or an explicit `[dash, gap]`. */
  dash?: boolean | [number, number];
  /** Join the last bin back to the first. Default: true on full circles. */
  closed?: boolean;
  /** Point marker on the scrubbed bin, riding the crosshair. Default: true. */
  showMarkers?: boolean;
  /** Marker radius in px. Default: 4. */
  markerRadius?: number;
  /** Delay before the clockwise draw starts, in ms. Default: 0. */
  enterDelay?: number;
  /** Morph duration in ms when `data` changes. Default: 500. */
  morphDuration?: number;
}

/** A line through the bin centres, drawn clockwise on enter. */
export function RadialLine({
  dataKey,
  stroke,
  strokeWidth = 2,
  strokeOpacity,
  dash,
  closed,
  showMarkers = true,
  markerRadius = 4,
  enterDelay = 0,
  morphDuration = DATA_TWEEN_MS,
}: RadialLineProps) {
  const {
    data,
    series,
    cx,
    cy,
    binAngles,
    isFullCircle,
    minValue,
    valueToRadius,
    theme,
    animate,
    animationDuration,
  } = useRadialChart();
  const s = series.find((x) => x.dataKey === dataKey);
  const color = stroke ?? s?.color ?? theme.foreground;
  const opacity = strokeOpacity ?? s?.opacity ?? 1;
  const isClosed = closed ?? isFullCircle;

  const targets = useMemo(
    () =>
      data.map((d) => valueToRadius(radialNumberAt(d, dataKey) ?? minValue)),
    [data, dataKey, minValue, valueToRadius]
  );
  // Lines draw (trim) rather than grow, so no radial enter here.
  const radii = useRadialRadii({
    targets,
    base: 0,
    grow: false,
    delay: 0,
    duration: animationDuration,
    morphDuration: animate ? morphDuration : 0,
  });

  const path = useDerivedValue(() =>
    radialCurvePath(cx, cy, binAngles, radii.value, isClosed)
  );

  const draw = useSharedValue(animate ? 0 : 1);
  // Mount only: replays remount the chart.
  useEffect(() => {
    if (!animate) {
      return;
    }
    draw.value = withDelay(
      enterDelay,
      withTiming(1, { duration: animationDuration, easing: CHART_EASING })
    );
  }, []);

  const intervals = useMemo<[number, number] | null>(() => {
    if (!dash) {
      return null;
    }
    return dash === true ? [strokeWidth, strokeWidth * 3] : dash;
  }, [dash, strokeWidth]);

  return (
    <>
      <Path
        color={color}
        end={draw}
        opacity={opacity}
        path={path}
        strokeCap="round"
        strokeJoin="round"
        strokeWidth={strokeWidth}
        style="stroke"
      >
        {intervals ? <DashPathEffect intervals={intervals} /> : null}
      </Path>
      {showMarkers ? (
        <RadialActiveDot color={color} r={markerRadius} radii={radii} />
      ) : null}
    </>
  );
}

/**
 * Dot on the scrubbed bin: its angle rides the crosshair spring, its radius
 * springs to the bin's value. Shared by `RadialLine` and `RadialArea`.
 */
export function RadialActiveDot({
  radii,
  color,
  r,
}: {
  radii: SharedValue<number[]>;
  color: string;
  r: number;
}) {
  const { cx, cy, crosshairAngle, activeIndex, touchOpacity, reducedMotion } =
    useRadialChart();
  const radius = useSharedValue(0);
  useAnimatedReaction(
    () => {
      const i = activeIndex.value;
      return i < 0 ? -1 : (radii.value[i] ?? 0);
    },
    (next, prev) => {
      if (next < 0) {
        return;
      }
      radius.value =
        prev === null || prev < 0 || reducedMotion
          ? next
          : withSpring(next, RADIAL_DOT_SPRING);
    }
  );
  const x = useDerivedValue(
    () => cx + radius.value * Math.sin(crosshairAngle.value)
  );
  const y = useDerivedValue(
    () => cy - radius.value * Math.cos(crosshairAngle.value)
  );
  const visible = useDerivedValue(() =>
    activeIndex.value >= 0 ? touchOpacity.value : 0
  );
  const halo = useMemo(() => withAlpha(color, 0.3), [color]);
  return (
    <Group opacity={visible}>
      <Circle color={halo} cx={x} cy={y} r={r * 2.4} />
      <Circle color={color} cx={x} cy={y} r={r} />
    </Group>
  );
}

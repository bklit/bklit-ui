import {
  Group,
  Path,
  type SkFont,
  Skia,
  type SkPath,
  Text,
  vec,
} from "@shopify/react-native-skia";
import { useEffect, useMemo } from "react";
import {
  useDerivedValue,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { CHART_EASING } from "./motion";
import {
  GRID_RING_SPRING,
  GRID_RING_STAGGER_MS,
  GRID_VALUE_LABEL_STAGGER_MS,
  gridLabelDelay,
  useRadar,
} from "./radar-context";

export interface RadarGridProps {
  /** Show level values (20, 40 …) up the first axis. Default: true. */
  showLabels?: boolean;
  /** Ring colour. Default: theme grid. */
  stroke?: string;
  /** Default: 1. */
  strokeOpacity?: number;
  /** "polygon" follows the axes (spider web); "circle" draws circles. Default: "polygon". */
  shape?: "polygon" | "circle";
}

/** Concentric rings that spring out from the centre, one after another. */
export function RadarGrid({
  showLabels = true,
  stroke,
  strokeOpacity = 1,
  shape = "polygon",
}: RadarGridProps) {
  const {
    metrics,
    radius,
    levels,
    maxValue,
    cx,
    cy,
    animate,
    enterDurationMs,
    staggerScale,
    getAngle,
    theme,
    fonts,
  } = useRadar();
  const factor = enterDurationMs / 1100;
  const stagger = GRID_RING_STAGGER_MS * staggerScale * factor;
  const labelDelay = gridLabelDelay(levels, stagger);
  const color = stroke ?? theme.grid;

  const rings = useMemo(
    () =>
      Array.from({ length: levels }, (_, i) => {
        const r = ((i + 1) * radius) / levels;
        const p = Skia.PathBuilder.Make();
        if (shape === "circle" || metrics.length < 3) {
          p.addCircle(cx, cy, r);
        } else {
          metrics.forEach((_, k) => {
            const a = getAngle(k);
            const x = cx + r * Math.cos(a);
            const y = cy + r * Math.sin(a);
            if (k === 0) {
              p.moveTo(x, y);
            } else {
              p.lineTo(x, y);
            }
          });
          p.close();
        }
        return { r, path: p.build() };
      }),
    [levels, radius, shape, metrics, getAngle, cx, cy]
  );

  return (
    <Group>
      {rings.map((ring, i) => (
        <GridRing
          animate={animate}
          color={color}
          cx={cx}
          cy={cy}
          delay={i * stagger}
          key={i}
          opacity={strokeOpacity}
          path={ring.path}
        />
      ))}
      {showLabels
        ? rings.map((ring, i) => (
            <LevelLabel
              animate={animate}
              color={theme.foregroundMuted}
              delay={labelDelay + i * GRID_VALUE_LABEL_STAGGER_MS * factor}
              font={fonts.level}
              key={i}
              text={String(Math.round(((i + 1) * maxValue) / levels))}
              x={cx + 4}
              y={cy - ring.r + 3}
            />
          ))
        : null}
    </Group>
  );
}

function GridRing({
  path,
  color,
  opacity,
  cx,
  cy,
  delay,
  animate,
}: {
  path: SkPath;
  color: string;
  opacity: number;
  cx: number;
  cy: number;
  delay: number;
  animate: boolean;
}) {
  const progress = useSharedValue(animate ? 0 : 1);
  // Mount only: replays remount the chart.
  useEffect(() => {
    if (animate) {
      progress.value = withDelay(delay, withSpring(1, GRID_RING_SPRING));
    }
  }, []);
  const transform = useDerivedValue(() => [{ scale: progress.value }]);
  const ringOpacity = useDerivedValue(
    () => Math.min(1, Math.max(0, progress.value)) * opacity
  );
  return (
    <Group opacity={ringOpacity} origin={vec(cx, cy)} transform={transform}>
      <Path
        color={color}
        path={path}
        strokeCap="round"
        strokeJoin="round"
        strokeWidth={1}
        style="stroke"
      />
    </Group>
  );
}

function LevelLabel({
  text,
  x,
  y,
  font,
  color,
  delay,
  animate,
}: {
  text: string;
  x: number;
  y: number;
  font: SkFont;
  color: string;
  delay: number;
  animate: boolean;
}) {
  const opacity = useSharedValue(animate ? 0 : 1);
  // Mount only: replays remount the chart.
  useEffect(() => {
    if (animate) {
      opacity.value = withDelay(
        delay,
        withTiming(1, { duration: 1100, easing: CHART_EASING })
      );
    }
  }, []);
  return (
    <Text color={color} font={font} opacity={opacity} text={text} x={x} y={y} />
  );
}

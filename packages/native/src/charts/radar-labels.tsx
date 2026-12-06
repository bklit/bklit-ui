import { Group, type SkFont, Text } from "@shopify/react-native-skia";
import { useEffect } from "react";
import {
  type SharedValue,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import {
  GRID_ANGLE_LABEL_FADE_MS,
  GRID_ANGLE_LABEL_STAGGER_MS,
  GRID_RING_STAGGER_MS,
  GRID_SPOKE_SPRING,
  gridLabelDelay,
  useRadar,
} from "./radar-context";

export interface RadarLabelsProps {
  /** Distance outside the outer ring, in px. Default: 16. */
  offset?: number;
  /** Default: theme label. */
  color?: string;
  /** Touched axis label colour. Default: theme foreground. */
  activeColor?: string;
}

/** Metric names around the outside; they slide out from the centre. */
export function RadarLabels({
  offset = 16,
  color,
  activeColor,
}: RadarLabelsProps) {
  const {
    metrics,
    radius,
    levels,
    cx,
    cy,
    getAngle,
    animate,
    enterDurationMs,
    staggerScale,
    theme,
    fonts,
    activeMetric,
    touchOpacity,
  } = useRadar();
  const factor = enterDurationMs / 1100;
  const delay = gridLabelDelay(
    levels,
    GRID_RING_STAGGER_MS * staggerScale * factor
  );
  const r = radius + offset;
  return (
    <Group>
      {metrics.map((metric, i) => {
        const a = getAngle(i);
        return (
          <AxisLabel
            activeColor={activeColor ?? theme.foreground}
            activeMetric={activeMetric}
            animate={animate}
            color={color ?? theme.label}
            cx={cx}
            cy={cy}
            delay={delay + i * GRID_ANGLE_LABEL_STAGGER_MS}
            font={fonts.label}
            index={i}
            key={metric.key}
            text={metric.label}
            touchOpacity={touchOpacity}
            x={cx + r * Math.cos(a)}
            y={cy + r * Math.sin(a)}
          />
        );
      })}
    </Group>
  );
}

function AxisLabel({
  text,
  x,
  y,
  cx,
  cy,
  font,
  color,
  activeColor,
  delay,
  animate,
  index,
  activeMetric,
  touchOpacity,
}: {
  text: string;
  x: number;
  y: number;
  cx: number;
  cy: number;
  font: SkFont;
  color: string;
  activeColor: string;
  delay: number;
  animate: boolean;
  index: number;
  activeMetric: SharedValue<number>;
  touchOpacity: SharedValue<number>;
}) {
  const position = useSharedValue(animate ? 0 : 1);
  const fade = useSharedValue(animate ? 0 : 1);
  // Mount only: replays remount the chart.
  useEffect(() => {
    if (animate) {
      position.value = withSpring(1, GRID_SPOKE_SPRING);
      fade.value = withDelay(
        delay,
        withTiming(1, { duration: GRID_ANGLE_LABEL_FADE_MS })
      );
    }
  }, []);
  const w = font.getTextWidth(text);
  const lx = useDerivedValue(() => cx + (x - cx) * position.value - w / 2);
  const ly = useDerivedValue(
    () => cy + (y - cy) * position.value + font.getSize() * 0.36
  );
  const active = useDerivedValue(() =>
    activeMetric.value === index ? touchOpacity.value : 0
  );
  const base = useDerivedValue(() => fade.value * (1 - active.value));
  const strong = useDerivedValue(() => fade.value * active.value);
  return (
    <>
      <Text
        color={color}
        font={font}
        opacity={base}
        text={text}
        x={lx}
        y={ly}
      />
      <Text
        color={activeColor}
        font={font}
        opacity={strong}
        text={text}
        x={lx}
        y={ly}
      />
    </>
  );
}

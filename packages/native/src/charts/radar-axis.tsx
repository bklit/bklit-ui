import { Group, Line } from "@shopify/react-native-skia";
import { useEffect } from "react";
import {
  type SharedValue,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withSpring,
} from "react-native-reanimated";
import {
  GRID_SPOKE_SPRING,
  GRID_SPOKE_STAGGER_MS,
  useRadar,
} from "./radar-context";

export interface RadarAxisProps {
  /** Spoke colour. Default: theme grid. */
  stroke?: string;
  /** Default: 1. */
  strokeOpacity?: number;
  /** Spoke colour under the finger. Default: theme crosshair. */
  activeStroke?: string;
}

/** Spokes from the centre to each metric; the touched one lights up. */
export function RadarAxis({
  stroke,
  strokeOpacity = 1,
  activeStroke,
}: RadarAxisProps) {
  const {
    metrics,
    radius,
    cx,
    cy,
    getAngle,
    animate,
    theme,
    activeMetric,
    touchOpacity,
  } = useRadar();
  return (
    <Group>
      {metrics.map((metric, i) => {
        const a = getAngle(i);
        return (
          <Spoke
            activeColor={activeStroke ?? theme.crosshair}
            activeMetric={activeMetric}
            animate={animate}
            color={stroke ?? theme.grid}
            cx={cx}
            cy={cy}
            delay={i * GRID_SPOKE_STAGGER_MS}
            index={i}
            key={metric.key}
            opacity={strokeOpacity}
            touchOpacity={touchOpacity}
            x={cx + radius * Math.cos(a)}
            y={cy + radius * Math.sin(a)}
          />
        );
      })}
    </Group>
  );
}

function Spoke({
  cx,
  cy,
  x,
  y,
  color,
  activeColor,
  opacity,
  delay,
  animate,
  index,
  activeMetric,
  touchOpacity,
}: {
  cx: number;
  cy: number;
  x: number;
  y: number;
  color: string;
  activeColor: string;
  opacity: number;
  delay: number;
  animate: boolean;
  index: number;
  activeMetric: SharedValue<number>;
  touchOpacity: SharedValue<number>;
}) {
  const progress = useSharedValue(animate ? 0 : 1);
  // Mount only: replays remount the chart.
  useEffect(() => {
    if (animate) {
      progress.value = withDelay(delay, withSpring(1, GRID_SPOKE_SPRING));
    }
  }, []);
  const p1 = { x: cx, y: cy };
  const p2 = useDerivedValue(() => ({
    x: cx + (x - cx) * progress.value,
    y: cy + (y - cy) * progress.value,
  }));
  const highlight = useDerivedValue(() =>
    activeMetric.value === index ? touchOpacity.value : 0
  );
  return (
    <>
      <Line color={color} opacity={opacity} p1={p1} p2={p2} strokeWidth={1} />
      <Line
        color={activeColor}
        opacity={highlight}
        p1={p1}
        p2={p2}
        strokeWidth={1.5}
      />
    </>
  );
}

import { Circle, Group, LinearGradient, vec } from "@shopify/react-native-skia";
import { useEffect, useMemo, useRef } from "react";
import {
  type SharedValue,
  useAnimatedReaction,
  useDerivedValue,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import {
  collectValues,
  getDate,
  getValue,
  useChart,
  withChartPlugin,
} from "./chart-context";
import { CHART_EASING, DATA_TWEEN_MS, EASE_IN_OUT } from "./motion";
import type { ChartTheme } from "./theme";

export interface ScatterProps {
  dataKey: string;
  /** Tooltip label. Default: `dataKey`. */
  label?: string;
  /** Dot colour. Default: the scatter palette by series order. */
  fill?: string;
  /** Ring / tooltip dot colour. Default: `fill`. */
  stroke?: string;
  /** Dot radius in px. Default: 5. */
  radius?: number;
  /** Offset ring stroke width in px; 0 draws no ring. Default: 0. */
  strokeWidth?: number;
  /** Gap between the dot and its ring in px. Default: 2. */
  ringGap?: number;
  /** Stroke drawn on the dot's edge in px. Default: 0. */
  outlineWidth?: number;
  /** Default: theme dot ring (card background). */
  outlineColor?: string;
  /** Sweep the points in left to right. Default: true. */
  animate?: boolean;
  /** Fade the other points while scrubbing. Default: true. */
  fadeOnHover?: boolean;
  /** Opacity of the other points while scrubbing. Default: 0.3. */
  inactiveOpacity?: number;
  /**
   * Colour each dot by its height: `from` at the bottom, `to` at the top.
   * Default stops: negative (red) → positive (green).
   */
  yGradient?: boolean | { from?: string; to?: string };
  /** Morph duration in ms when `data` changes. Default: 500. */
  morphDuration?: number;
}

/** Native counterpart of web `defaultScatterColors` (`--chart-1…5`). */
export function scatterPalette(theme: ChartTheme): string[] {
  return [
    theme.linePrimary,
    theme.lineSecondary,
    theme.chart3,
    theme.positive,
    theme.chart5,
  ];
}

/** Web `series-markers.tsx`: dim siblings over 0.15s. */
const DIM_MS = 150;
/** Width of the soft leading edge of the left-to-right reveal, in px. */
const REVEAL_EDGE = 48;

interface Point {
  key: number;
  index: number;
  x: number;
  y: number;
}

function ScatterImpl({
  dataKey,
  fill,
  stroke,
  radius = 5,
  strokeWidth = 0,
  ringGap = 2,
  outlineWidth = 0,
  outlineColor,
  animate = true,
  fadeOnHover = true,
  inactiveOpacity = 0.3,
  yGradient,
  morphDuration = DATA_TWEEN_MS,
}: ScatterProps) {
  const {
    data,
    xDataKey,
    xScale,
    yScale,
    series,
    theme,
    width,
    height,
    margin,
    reducedMotion,
    revealProgress,
    activeIndex,
    tooltipOpacity,
    pointOffsets,
  } = useChart();
  const offsets = pointOffsets?.[dataKey];

  const color =
    fill ??
    series.find((s) => s.dataKey === dataKey)?.stroke ??
    theme.linePrimary;
  const ringColor = stroke ?? color;

  const points = useMemo<Point[]>(() => {
    const out: Point[] = [];
    data.forEach((d, index) => {
      const v = getValue(d, dataKey);
      if (v === null) {
        return;
      }
      const date = getDate(d, xDataKey);
      out.push({
        // Jittered rows can share a date, so key them by index instead.
        key: offsets ? index : date.getTime(),
        index,
        x: xScale(date) + (offsets?.dx[index] ?? 0),
        y: yScale(v) + (offsets?.dy[index] ?? 0),
      });
    });
    return out;
  }, [data, dataKey, xDataKey, xScale, yScale, offsets]);

  const gradient = useMemo(() => {
    if (!yGradient) {
      return null;
    }
    const custom = yGradient === true ? {} : yGradient;
    return {
      from: custom.from ?? theme.negative,
      to: custom.to ?? theme.positive,
    };
  }, [yGradient, theme]);

  const top = margin.top;
  const bottom = height - margin.bottom;
  const left = margin.left;
  const plotWidth = Math.max(1, width - margin.left - margin.right);

  return (
    <Group>
      {points.map((p) => (
        <ScatterPoint
          activeIndex={activeIndex}
          animate={animate && !reducedMotion}
          bottom={bottom}
          color={color}
          fadeOnHover={fadeOnHover}
          gradient={gradient}
          inactiveOpacity={inactiveOpacity}
          // Date (or index) keys: a data change morphs each point into place.
          key={p.key}
          left={left}
          morphDuration={morphDuration}
          outlineColor={outlineColor ?? theme.dotRing}
          outlineWidth={outlineWidth}
          plotWidth={plotWidth}
          point={p}
          radius={radius}
          revealProgress={revealProgress}
          ringColor={ringColor}
          ringGap={ringGap}
          strokeWidth={strokeWidth}
          tooltipOpacity={tooltipOpacity}
          top={top}
        />
      ))}
    </Group>
  );
}

function ScatterPoint({
  point,
  color,
  ringColor,
  gradient,
  radius,
  strokeWidth,
  ringGap,
  outlineWidth,
  outlineColor,
  animate,
  fadeOnHover,
  inactiveOpacity,
  morphDuration,
  revealProgress,
  activeIndex,
  tooltipOpacity,
  left,
  plotWidth,
  top,
  bottom,
}: {
  point: Point;
  color: string;
  ringColor: string;
  gradient: { from: string; to: string } | null;
  radius: number;
  strokeWidth: number;
  ringGap: number;
  outlineWidth: number;
  outlineColor: string;
  animate: boolean;
  fadeOnHover: boolean;
  inactiveOpacity: number;
  morphDuration: number;
  revealProgress: SharedValue<number>;
  activeIndex: SharedValue<number>;
  tooltipOpacity: SharedValue<number>;
  left: number;
  plotWidth: number;
  top: number;
  bottom: number;
}) {
  const cx = useSharedValue(point.x);
  const cy = useSharedValue(point.y);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = { duration: morphDuration, easing: CHART_EASING };
    cx.value = withTiming(point.x, t);
    cy.value = withTiming(point.y, t);
  }, [point.x, point.y, morphDuration, cx, cy]);

  // Web clip reveal: points appear as the sweep passes them.
  const reveal = useDerivedValue(() => {
    if (!animate) {
      return 1;
    }
    const front = revealProgress.value * (plotWidth + REVEAL_EDGE);
    const t = (front - (cx.value - left)) / REVEAL_EDGE;
    return Math.min(1, Math.max(0, t));
  });

  const dim = useSharedValue(1);
  const index = point.index;
  useAnimatedReaction(
    () =>
      fadeOnHover && tooltipOpacity.value === 1 && activeIndex.value !== index
        ? inactiveOpacity
        : 1,
    (next, prev) => {
      if (next !== prev) {
        dim.value = withTiming(next, { duration: DIM_MS, easing: EASE_IN_OUT });
      }
    }
  );
  const opacity = useDerivedValue(() => dim.value * reveal.value);
  const r = useDerivedValue(() => radius * (0.4 + 0.6 * reveal.value));
  const ringR = useDerivedValue(() => r.value + ringGap + strokeWidth / 2);
  const outlineR = useDerivedValue(() =>
    Math.max(0, r.value - outlineWidth / 2)
  );

  const shader = gradient ? (
    <LinearGradient
      colors={[gradient.from, gradient.to]}
      end={vec(0, top)}
      start={vec(0, bottom)}
    />
  ) : null;

  return (
    <Group opacity={opacity}>
      <Circle color={color} cx={cx} cy={cy} r={r}>
        {shader}
      </Circle>
      {outlineWidth > 0 ? (
        <Circle
          color={outlineColor}
          cx={cx}
          cy={cy}
          r={outlineR}
          strokeWidth={outlineWidth}
          style="stroke"
        />
      ) : null}
      {strokeWidth > 0 ? (
        <Circle
          color={ringColor}
          cx={cx}
          cy={cy}
          r={ringR}
          strokeWidth={strokeWidth}
          style="stroke"
        >
          {shader}
        </Circle>
      ) : null}
    </Group>
  );
}

export const Scatter = withChartPlugin(ScatterImpl, {
  series: (props, index, theme) => {
    const palette = scatterPalette(theme);
    return {
      dataKey: props.dataKey,
      label: props.label ?? props.dataKey,
      stroke:
        props.fill ??
        props.stroke ??
        palette[index % palette.length] ??
        theme.linePrimary,
      strokeWidth: props.radius ?? 5,
    };
  },
  yValues: (props, data) => collectValues(data, [props.dataKey]),
});

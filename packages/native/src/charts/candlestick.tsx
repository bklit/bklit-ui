import { Group, Rect, RoundedRect } from "@shopify/react-native-skia";
import { useEffect, useRef } from "react";
import {
  type SharedValue,
  useAnimatedReaction,
  useDerivedValue,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import {
  collectValues,
  getValue,
  useChart,
  withChartPlugin,
} from "./chart-context";
import { CHART_EASING, DATA_TWEEN_MS, EASE_IN_OUT } from "./motion";

export interface CandlestickProps {
  /** Play the enter animation. Default: true. */
  animate?: boolean;
  /** Fill for close ≥ open. Default: theme positive (emerald). */
  positiveFill?: string;
  /** Fill for close < open. Default: theme negative (red). */
  negativeFill?: string;
  /** Opacity of the other candles while scrubbing. Default: 0.3. */
  fadedOpacity?: number;
  /** Dim the other candles while scrubbing. Default: true. */
  showHoverFade?: boolean;
  /** Gap between candles as a fraction of the slot. Set by `<CandlestickChart>`. */
  candleGap?: number;
  /** Fixed body width in px. Set by `<CandlestickChart>`. */
  candleWidth?: number;
  /** Morph duration in ms when `data` changes. Default: 500. */
  morphDuration?: number;
}

/** Web `candlestick.tsx`. */
const WICK_WIDTH = 1.5;
const BODY_RADIUS = 1;
/** Web hover fade: `opacity 0.15s ease-in-out`. */
const DIM_MS = 150;
/** Web default enter: spring { duration: 0.8, bounce: 0.15 }. */
const ENTER_SPRING = { duration: 800, dampingRatio: 0.85 };
const ENTER_FADE_MS = 150;

interface CandleGeometry {
  cx: number;
  bodyTop: number;
  bodyHeight: number;
  wickTop: number;
  wickHeight: number;
  positive: boolean;
}

function CandlestickImpl({
  animate = true,
  positiveFill,
  negativeFill,
  fadedOpacity = 0.3,
  showHoverFade = true,
  candleGap = 0.2,
  candleWidth,
  morphDuration = DATA_TWEEN_MS,
}: CandlestickProps) {
  const {
    data,
    xs,
    yScale,
    width,
    margin,
    theme,
    animationDuration,
    reducedMotion,
    activeIndex,
    tooltipOpacity,
  } = useChart();

  const n = xs.length;
  const slot =
    n > 1
      ? ((xs[n - 1] ?? 0) - (xs[0] ?? 0)) / (n - 1)
      : width - margin.left - margin.right;
  const bodyWidth = Math.max(1, candleWidth ?? slot * (1 - candleGap));
  const up = positiveFill ?? theme.positive;
  const down = negativeFill ?? theme.negative;
  const stagger = n > 0 ? (animationDuration * 0.6) / n : 0;
  const animated = animate && !reducedMotion;

  return (
    <Group>
      {data.map((d, i) => {
        const open = getValue(d, "open");
        const high = getValue(d, "high");
        const low = getValue(d, "low");
        const close = getValue(d, "close");
        if (open === null || high === null || low === null || close === null) {
          return null;
        }
        const yOpen = yScale(open);
        const yClose = yScale(close);
        const yHigh = yScale(high);
        const yLow = yScale(low);
        const geometry: CandleGeometry = {
          cx: xs[i] ?? 0,
          bodyTop: Math.min(yOpen, yClose),
          bodyHeight: Math.abs(yClose - yOpen) || 1,
          wickTop: Math.min(yHigh, yLow),
          wickHeight: Math.abs(yLow - yHigh) || 1,
          positive: close >= open,
        };
        return (
          <AnimatedCandle
            activeIndex={activeIndex}
            animated={animated}
            bodyWidth={bodyWidth}
            color={geometry.positive ? up : down}
            delay={i * stagger}
            fadedOpacity={showHoverFade ? fadedOpacity : 1}
            geometry={geometry}
            index={i}
            // Index keys: a data change morphs each candle into place.
            key={i}
            morphDuration={morphDuration}
            tooltipOpacity={tooltipOpacity}
          />
        );
      })}
    </Group>
  );
}

function AnimatedCandle({
  geometry,
  index,
  bodyWidth,
  color,
  animated,
  delay,
  morphDuration,
  fadedOpacity,
  activeIndex,
  tooltipOpacity,
}: {
  geometry: CandleGeometry;
  index: number;
  bodyWidth: number;
  color: string;
  animated: boolean;
  delay: number;
  morphDuration: number;
  fadedOpacity: number;
  activeIndex: SharedValue<number>;
  tooltipOpacity: SharedValue<number>;
}) {
  const cx = useSharedValue(geometry.cx);
  const bw = useSharedValue(bodyWidth);
  const bodyTop = useSharedValue(geometry.bodyTop);
  const bodyH = useSharedValue(geometry.bodyHeight);
  const wickTop = useSharedValue(geometry.wickTop);
  const wickH = useSharedValue(geometry.wickHeight);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = { duration: morphDuration, easing: CHART_EASING };
    cx.value = withTiming(geometry.cx, t);
    bw.value = withTiming(bodyWidth, t);
    bodyTop.value = withTiming(geometry.bodyTop, t);
    bodyH.value = withTiming(geometry.bodyHeight, t);
    wickTop.value = withTiming(geometry.wickTop, t);
    wickH.value = withTiming(geometry.wickHeight, t);
  }, [
    geometry.cx,
    geometry.bodyTop,
    geometry.bodyHeight,
    geometry.wickTop,
    geometry.wickHeight,
    bodyWidth,
    morphDuration,
    cx,
    bw,
    bodyTop,
    bodyH,
    wickTop,
    wickH,
  ]);

  // Web enter: scaleY 0 → 1 about the wick centre on a staggered spring,
  // with a quick opacity fade.
  const progress = useSharedValue(animated ? 0 : 1);
  const fade = useSharedValue(animated ? 0 : 1);
  // Mount only: replays remount the chart.
  useEffect(() => {
    if (!animated) {
      return;
    }
    progress.value = withDelay(delay, withSpring(1, ENTER_SPRING));
    fade.value = withDelay(delay, withTiming(1, { duration: ENTER_FADE_MS }));
  }, []);

  // Read every shared value inline: useDerivedValue only tracks values its
  // own closure touches, not ones read inside a helper worklet.
  const drawnWickTop = useDerivedValue(
    () => wickTop.value + (wickH.value / 2) * (1 - progress.value)
  );
  const drawnWickH = useDerivedValue(() =>
    Math.max(0, wickH.value * progress.value)
  );
  const drawnBodyTop = useDerivedValue(() => {
    const center = wickTop.value + wickH.value / 2;
    return center + (bodyTop.value - center) * progress.value;
  });
  const drawnBodyH = useDerivedValue(() =>
    Math.max(0, bodyH.value * progress.value)
  );
  const wickX = useDerivedValue(() => cx.value - WICK_WIDTH / 2);
  const bodyX = useDerivedValue(() => cx.value - bw.value / 2);

  // Siblings dim while scrubbing; restore on release.
  const dim = useSharedValue(1);
  useAnimatedReaction(
    () =>
      tooltipOpacity.value === 1 && activeIndex.value !== index
        ? fadedOpacity
        : 1,
    (next, prev) => {
      if (next !== prev) {
        dim.value = withTiming(next, { duration: DIM_MS, easing: EASE_IN_OUT });
      }
    }
  );
  const opacity = useDerivedValue(() => dim.value * fade.value);

  return (
    <Group opacity={opacity}>
      <Rect
        color={color}
        height={drawnWickH}
        width={WICK_WIDTH}
        x={wickX}
        y={drawnWickTop}
      />
      <RoundedRect
        color={color}
        height={drawnBodyH}
        r={BODY_RADIUS}
        width={bw}
        x={bodyX}
        y={drawnBodyTop}
      />
    </Group>
  );
}

export const Candlestick = withChartPlugin(CandlestickImpl, {
  yValues: (_props, data) => collectValues(data, ["high", "low"]),
});

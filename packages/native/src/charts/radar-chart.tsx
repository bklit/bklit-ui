import { Canvas, matchFont } from "@shopify/react-native-skia";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  type LayoutChangeEvent,
  Platform,
  type StyleProp,
  useColorScheme,
  View,
  type ViewStyle,
} from "react-native";
import { GestureDetector, usePanGesture } from "react-native-gesture-handler";
import {
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { EASE_IN_OUT } from "./motion";
import {
  RadarContext,
  type RadarContextValue,
  type RadarData,
  type RadarFonts,
  type RadarMetric,
  radarPalette,
} from "./radar-context";
import { type ChartTheme, darkChartTheme, lightChartTheme } from "./theme";

export interface RadarChartProps {
  /** One polygon per series. */
  data: RadarData[];
  /** One axis per metric, clockwise from the top. */
  metrics: RadarMetric[];
  /** Fixed side in px. Default: the container width. */
  size?: number;
  /** Concentric grid rings. Default: 5. */
  levels?: number;
  /** Space around the grid for axis labels, in px. Default: 44. */
  margin?: number;
  /** Value at the outer ring. Default: 100 (web scale). */
  maxValue?: number;
  /** Play enter animations. Default: true. */
  animate?: boolean;
  /** Enter animation budget in ms. Default: 1100. */
  enterDurationMs?: number;
  /** Scales the grid / series stagger (1 = web timing). */
  staggerScale?: number;
  /** Override resolved light/dark tokens. */
  theme?: Partial<ChartTheme>;
  /** JS-thread callback when the touched series changes; `null` on release. */
  onHoverChange?: (index: number | null) => void;
  /** JS-thread callback when the touched axis changes; `null` on release. */
  onActiveIndexChange?: (metricIndex: number | null) => void;
  style?: StyleProp<ViewStyle>;
  /** RadarGrid, RadarAxis, RadarLabels, RadarArea, RadarTooltip. */
  children: ReactNode;
}

/** Web `opacity 0.15s` on series dim. */
const TOUCH_FADE_MS = 150;

const fontFamily = Platform.select({
  ios: "Helvetica Neue",
  default: "sans-serif",
});

/**
 * Radar (spider) chart. Touch and drag to pick an axis and the nearest
 * series; everything animates on the UI thread.
 */
export function RadarChart({
  data,
  metrics,
  size: sizeProp,
  levels = 5,
  margin = 44,
  maxValue = 100,
  animate = true,
  enterDurationMs = 1100,
  staggerScale = 1,
  theme: themeOverride,
  onHoverChange,
  onActiveIndexChange,
  style,
  children,
}: RadarChartProps) {
  const scheme = useColorScheme();
  const reducedMotion = useReducedMotion();
  const [width, setWidth] = useState(0);
  const size = sizeProp ?? width;

  const theme = useMemo(
    () => ({
      ...(scheme === "dark" ? darkChartTheme : lightChartTheme),
      ...themeOverride,
    }),
    [scheme, themeOverride]
  );
  const fonts = useMemo<RadarFonts>(
    () => ({
      label: matchFont({ fontFamily, fontSize: 11, fontWeight: "500" }),
      level: matchFont({ fontFamily, fontSize: 9, fontWeight: "400" }),
      tooltip: matchFont({ fontFamily, fontSize: 13, fontWeight: "400" }),
      tooltipStrong: matchFont({ fontFamily, fontSize: 13, fontWeight: "600" }),
    }),
    []
  );

  const radius = Math.max(0, size / 2 - margin);
  const cx = size / 2;
  const cy = size / 2;
  const count = metrics.length;

  const getAngle = useCallback(
    (i: number) => (i * Math.PI * 2) / Math.max(1, count) - Math.PI / 2,
    [count]
  );
  const getPointPosition = useCallback(
    (i: number, value: number) => {
      const a = getAngle(i);
      const r = (Math.max(0, value) / maxValue) * radius;
      return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
    },
    [getAngle, maxValue, radius, cx, cy]
  );
  const getColor = useCallback(
    (i: number) => {
      const palette = radarPalette(theme);
      return data[i]?.color ?? (palette[i % palette.length] as string);
    },
    [data, theme]
  );

  const activeIndex = useSharedValue(-1);
  const activeMetric = useSharedValue(-1);
  const touchOpacity = useSharedValue(0);

  // Layout read by the gesture worklet.
  const values = useMemo(
    () => data.map((d) => metrics.map((m) => d.values[m.key] ?? 0)),
    [data, metrics]
  );
  const geometry = useSharedValue({ cx, cy, radius, maxValue, count, values });
  useEffect(() => {
    geometry.value = { cx, cy, radius, maxValue, count, values };
  }, [geometry, cx, cy, radius, maxValue, count, values]);

  const hoverRef = useRef(onHoverChange);
  hoverRef.current = onHoverChange;
  const metricRef = useRef(onActiveIndexChange);
  metricRef.current = onActiveIndexChange;
  const notify = useCallback((series: number, metric: number) => {
    hoverRef.current?.(series < 0 ? null : series);
    metricRef.current?.(metric < 0 ? null : metric);
  }, []);

  const fadeMs = reducedMotion ? 0 : TOUCH_FADE_MS;

  const locate = (x: number, y: number) => {
    "worklet";
    const g = geometry.value;
    if (g.count === 0 || g.radius <= 0) {
      return;
    }
    const dx = x - g.cx;
    const dy = y - g.cy;
    // 0 at the top axis, clockwise.
    const step = (Math.PI * 2) / g.count;
    const turn = Math.atan2(dy, dx) + Math.PI / 2;
    const k = ((Math.round(turn / step) % g.count) + g.count) % g.count;
    // Finger distance along that axis, in data units.
    const a = k * step - Math.PI / 2;
    const along = dx * Math.cos(a) + dy * Math.sin(a);
    const v = (along / g.radius) * g.maxValue;
    let best = -1;
    let bestDist = Number.POSITIVE_INFINITY;
    for (let s = 0; s < g.values.length; s++) {
      const d = Math.abs((g.values[s]?.[k] ?? 0) - v);
      if (d < bestDist) {
        bestDist = d;
        best = s;
      }
    }
    if (k !== activeMetric.value || best !== activeIndex.value) {
      activeMetric.value = k;
      activeIndex.value = best;
      scheduleOnRN(notify, best, k);
    }
  };

  const pan = usePanGesture({
    // Sideways drags scrub; vertical drags fall through to the scroll view.
    maxPointers: 1,
    activeOffsetX: [-6, 6],
    failOffsetY: [-12, 12],
    onBegin: (e) => {
      "worklet";
      locate(e.x, e.y);
      touchOpacity.value = withTiming(1, {
        duration: fadeMs,
        easing: EASE_IN_OUT,
      });
    },
    onUpdate: (e) => {
      "worklet";
      locate(e.x, e.y);
    },
    onFinalize: () => {
      "worklet";
      touchOpacity.value = withTiming(0, {
        duration: fadeMs,
        easing: EASE_IN_OUT,
      });
      activeIndex.value = -1;
      activeMetric.value = -1;
      scheduleOnRN(notify, -1, -1);
    },
  });

  const onLayout = useCallback((e: LayoutChangeEvent) => {
    setWidth(Math.round(e.nativeEvent.layout.width));
  }, []);

  const ctx: RadarContextValue = {
    data,
    metrics,
    size,
    radius,
    cx,
    cy,
    levels,
    maxValue,
    animate: animate && !reducedMotion,
    enterDurationMs,
    staggerScale,
    theme,
    fonts,
    getColor,
    getAngle,
    getPointPosition,
    activeIndex,
    activeMetric,
    touchOpacity,
  };

  return (
    <View
      onLayout={onLayout}
      style={[
        sizeProp === undefined
          ? { width: "100%", aspectRatio: 1 }
          : { width: sizeProp, height: sizeProp },
        style,
      ]}
    >
      {size > 10 ? (
        <GestureDetector gesture={pan}>
          <Canvas style={{ width: size, height: size }}>
            {/* Context doesn't cross the Skia reconciler, so re-provide it. */}
            <RadarContext.Provider value={ctx}>
              {children}
            </RadarContext.Provider>
          </Canvas>
        </GestureDetector>
      ) : null}
    </View>
  );
}

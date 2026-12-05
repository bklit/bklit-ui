import { Canvas, matchFont } from "@shopify/react-native-skia";
import { max } from "d3-array";
import { scaleLinear } from "d3-scale";
import {
  Children,
  isValidElement,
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
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { EASE_IN_OUT } from "./motion";
import { radarPalette } from "./radar-context";
import {
  RADIAL_CROSSHAIR_SPRING,
  type RadialAngleType,
  RadialContext,
  type RadialContextValue,
  type RadialFonts,
  type RadialMaxValue,
  type RadialOrientation,
  type RadialSeries,
  type ResolvedRadialSeries,
  radialNumberAt,
} from "./radial-context";
import {
  cartesianToAngle,
  defaultRadialLayout,
  degreesToRadians,
  isFullArc,
  type RadialLayout,
  radialArcBounds,
  radialArcFraction,
  radialValueToRadius,
  shortestAngle,
} from "./radial-geometry";
import {
  layoutRadialLegend,
  RADIAL_LEGEND_GAP,
  type RadialLegendProps,
} from "./radial-legend";
import { type ChartTheme, darkChartTheme, lightChartTheme } from "./theme";

export interface RadialChartProps {
  /** One datum per angular bin, clockwise from the start angle. */
  data: Record<string, unknown>[];
  /** Bin label / category key. Default: "time". */
  xDataKey?: string;
  /** Series, innermost / first stacked first. */
  series: RadialSeries[];
  /** Override ring radii (fractions of the chart radius). */
  layout?: Partial<RadialLayout>;
  /** What the angle encodes. Default: "clock". */
  angleType?: RadialAngleType;
  /**
   * Last bin with data ("now"). Default: the last bin where any series has
   * a value. Bins after it are future bins (ghosts, rest-of-day).
   */
  nowIndex?: number;
  /**
   * Track "now": future bins, totals up to now, and the scrubber resting on
   * the end of the now bin. Default: true for "clock" and "time".
   */
  trackNow?: boolean;
  /** "radial" (default) or "angular" (one ring per bin, `RadialRingBar`). */
  orientation?: RadialOrientation;
  /** `angular`: gap between rings as a fraction of a ring step. Default: 0.3. */
  ringGap?: number;
  /** Arc start in degrees, 0 = 12 o'clock, clockwise. Default: 0. */
  startAngle?: number;
  /** Arc end in degrees. Default: `startAngle + 360`. */
  endAngle?: number;
  /** Crop the canvas to a partial arc's bounding box. Default: true. */
  fitArc?: boolean;
  /** Shared value scale for every layer. Default: "stacked". */
  maxValue?: RadialMaxValue;
  /** Value at the band base. "auto" = smallest value. Default: 0. */
  minValue?: number | "auto";
  /** Extra datum keys (not series) included in the auto domain. */
  valueKeys?: string[];
  /** Round an automatic domain to nice tick values. Default: true. */
  niceValues?: boolean;
  /** Enter animations. Default: true (off under Reduce Motion). */
  animate?: boolean;
  /** Reveal duration in ms. Default: 1100. */
  animationDuration?: number;
  /** Override resolved light/dark tokens. */
  theme?: Partial<ChartTheme>;
  /** JS-thread callback when the scrubbed bin changes; `null` on release. */
  onActiveIndexChange?: (index: number | null) => void;
  style?: StyleProp<ViewStyle>;
  /** RadialAxis, RadialBar, RadialArea, RadialLine, RadialScrubber, RadialCenter. */
  children?: ReactNode;
}

/** Room outside the label ring for label glyphs. */
const PAD = 14;

const fontFamily = Platform.select({
  ios: "Helvetica Neue",
  default: "sans-serif",
});
const monoFamily = Platform.select({ ios: "Menlo", default: "monospace" });

const pad2 = (n: number) => String(n).padStart(2, "0");

/** Bin label: "HH:MM" for time axes, short dates, else the raw value. */
function binLabel(value: unknown, angleType: RadialAngleType): string {
  if (
    angleType === "time" &&
    (value instanceof Date || typeof value === "number")
  ) {
    const d = value instanceof Date ? value : new Date(value);
    return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  }
  return value instanceof Date
    ? value.toLocaleDateString("en-US", { month: "short", day: "numeric" })
    : String(value ?? "");
}

/** The `<RadialLegend>` child's props, when there is one. */
function findLegendProps(children: ReactNode): RadialLegendProps | null {
  let found: RadialLegendProps | null = null;
  Children.forEach(children, (child) => {
    if (
      !found &&
      isValidElement(child) &&
      (child.type as { isRadialLegend?: boolean }).isRadialLegend
    ) {
      found = child.props as RadialLegendProps;
    }
  });
  return found;
}

/** Single values and per-bin sums of `keys` (+ `extraKeys` as singles). */
function collectValues(
  data: Record<string, unknown>[],
  keys: string[],
  extraKeys: string[]
) {
  const singles: number[] = [];
  const sums: number[] = [];
  for (const d of data) {
    let sum = 0;
    for (const key of keys) {
      const v = radialNumberAt(d, key);
      if (v !== null) {
        singles.push(v);
        sum += v;
      }
    }
    sums.push(sum);
    for (const key of extraKeys) {
      const v = radialNumberAt(d, key);
      if (v !== null) {
        singles.push(v);
        sums.push(v);
      }
    }
  }
  return { singles, sums };
}

function resolveDomain(
  data: Record<string, unknown>[],
  keys: string[],
  extraKeys: string[],
  maxValue: RadialMaxValue,
  minValue: number | "auto",
  nice: boolean
): [number, number] {
  const { singles, sums } = collectValues(data, keys, extraKeys);
  const autoMin = minValue === "auto";
  const low = autoMin ? Math.min(0, ...singles) : minValue;
  let hi =
    typeof maxValue === "number"
      ? maxValue
      : ((maxValue === "auto" ? max(singles) : max(sums)) ?? 1);
  if (hi <= low) {
    hi = low + 1;
  }
  if (!nice || typeof maxValue === "number") {
    return [low, hi];
  }
  const [a, b] = scaleLinear().domain([low, hi]).nice(5).domain();
  return [autoMin ? (a ?? low) : low, b ?? hi];
}

/**
 * Radial (polar) chart: bins around the angle, values outward along the
 * radius. Drag sideways, then around the ring, to scrub bins.
 */
export function RadialChart({
  data,
  xDataKey = "time",
  series: seriesProp,
  layout: layoutProp,
  angleType = "clock",
  nowIndex: nowIndexProp,
  trackNow: trackNowProp,
  orientation = "radial",
  ringGap = 0.3,
  startAngle: startDeg = 0,
  endAngle: endDeg,
  fitArc = true,
  maxValue: maxValueProp = "stacked",
  minValue: minValueProp = 0,
  valueKeys,
  niceValues = true,
  animate = true,
  animationDuration = 1100,
  theme: themeOverride,
  onActiveIndexChange,
  style,
  children,
}: RadialChartProps) {
  const scheme = useColorScheme();
  const reducedMotion = useReducedMotion();
  const [width, setWidth] = useState(0);

  const theme = useMemo(
    () => ({
      ...(scheme === "dark" ? darkChartTheme : lightChartTheme),
      ...themeOverride,
    }),
    [scheme, themeOverride]
  );
  const layout = useMemo(
    () => ({ ...defaultRadialLayout, ...layoutProp }),
    [layoutProp]
  );

  const startAngle = degreesToRadians(startDeg);
  const endAngle = degreesToRadians(endDeg ?? startDeg + 360);
  const isFullCircle = isFullArc(startAngle, endAngle);

  // Size: the arc's bounding box, scaled to the container width.
  const bounds = useMemo(
    () =>
      fitArc
        ? radialArcBounds(startAngle, endAngle)
        : { minX: -1, maxX: 1, minY: -1, maxY: 1 },
    [fitArc, startAngle, endAngle]
  );
  const spanX = bounds.maxX - bounds.minX;
  const spanY = bounds.maxY - bounds.minY;
  const radius = Math.max(0, (width - PAD * 2) / Math.max(spanX, 1e-6));
  const plotHeight = Math.round(radius * spanY + PAD * 2);
  const cx = PAD - bounds.minX * radius;
  const cy = PAD - bounds.minY * radius;

  const fonts = useMemo<RadialFonts>(() => {
    const centerSize = Math.round(
      Math.min(30, Math.max(16, radius * layout.center * 0.4))
    );
    return {
      label: matchFont({ fontFamily, fontSize: 11, fontWeight: "500" }),
      tick: matchFont({ fontFamily, fontSize: 9, fontWeight: "400" }),
      centerValue: matchFont({
        fontFamily,
        fontSize: centerSize,
        fontWeight: "700",
      }),
      centerLabel: matchFont({ fontFamily, fontSize: 12, fontWeight: "500" }),
      centerDelta: matchFont({ fontFamily, fontSize: 12, fontWeight: "700" }),
      mono: matchFont({
        fontFamily: monoFamily,
        fontSize: 11,
        fontWeight: "400",
      }),
      legend: matchFont({ fontFamily, fontSize: 13, fontWeight: "400" }),
      legendStrong: matchFont({ fontFamily, fontSize: 13, fontWeight: "700" }),
    };
  }, [radius, layout.center]);

  const series = useMemo<ResolvedRadialSeries[]>(() => {
    const palette = radarPalette(theme);
    return seriesProp.map((s, i) => ({
      dataKey: s.dataKey,
      label: s.label ?? s.dataKey,
      color: s.color ?? (palette[i % palette.length] as string),
      opacity: s.opacity ?? 1,
      rampFrom: s.rampFrom ?? 1,
      emphasize: s.emphasize ?? false,
    }));
  }, [seriesProp, theme]);

  const [minValue, maxValue] = useMemo(
    () =>
      resolveDomain(
        data,
        series.map((s) => s.dataKey),
        valueKeys ?? [],
        maxValueProp,
        minValueProp,
        niceValues
      ),
    [data, series, valueKeys, maxValueProp, minValueProp, niceValues]
  );

  const binCount = data.length;
  const binWidth = (endAngle - startAngle) / Math.max(1, binCount);
  const binAngles = useMemo(
    () =>
      Array.from(
        { length: binCount },
        (_, i) => startAngle + (i + 0.5) * binWidth
      ),
    [binCount, startAngle, binWidth]
  );
  const binStartAngle = useCallback(
    (i: number) => startAngle + i * binWidth,
    [startAngle, binWidth]
  );
  const binLabels = useMemo(
    () => data.map((d) => binLabel(d[xDataKey], angleType)),
    [data, xDataKey, angleType]
  );

  // Now tracking (web): future bins have no series value at all.
  const trackNow = trackNowProp ?? angleType !== "band";
  const futureBins = useMemo(
    () =>
      data.map(
        (d) =>
          trackNow && series.every((s) => radialNumberAt(d, s.dataKey) === null)
      ),
    [data, series, trackNow]
  );
  const nowIndex = useMemo(() => {
    if (nowIndexProp !== undefined) {
      return nowIndexProp;
    }
    for (let i = data.length - 1; i >= 0; i--) {
      if (series.some((s) => radialNumberAt(data[i], s.dataKey) !== null)) {
        return i;
      }
    }
    return data.length - 1;
  }, [nowIndexProp, data, series]);
  const totals = useMemo(() => {
    const out: Record<string, number> = {};
    for (const s of series) {
      out[s.dataKey] = data.reduce(
        (sum, d, i) =>
          futureBins[i] ? sum : sum + (radialNumberAt(d, s.dataKey) ?? 0),
        0
      );
    }
    return out;
  }, [data, series, futureBins]);

  // Legend strip under the plot (drawn by <RadialLegend> in the canvas).
  const legendProps = findLegendProps(children);
  const legendLayout = useMemo(
    () =>
      legendProps
        ? layoutRadialLegend({
            series,
            totals,
            fonts,
            width,
            formatValue: legendProps.formatValue,
            showValues: legendProps.showValues,
          })
        : null,
    [legendProps, series, totals, fonts, width]
  );
  const legendHeight = legendLayout
    ? legendLayout.height + RADIAL_LEGEND_GAP
    : 0;
  const legendTop = plotHeight + RADIAL_LEGEND_GAP;
  const height = plotHeight + legendHeight;

  const centerRadius = radius * layout.center;
  const innerRadius = radius * layout.bandInner;
  const outerRadius = radius * layout.bandOuter;
  const valueToRadius = useCallback(
    (v: number) =>
      radialValueToRadius(v, minValue, maxValue, innerRadius, outerRadius),
    [minValue, maxValue, innerRadius, outerRadius]
  );
  const valueToAngle = useCallback(
    (v: number) => {
      const t =
        maxValue > minValue ? (v - minValue) / (maxValue - minValue) : 0;
      return startAngle + Math.min(1, Math.max(0, t)) * (endAngle - startAngle);
    },
    [minValue, maxValue, startAngle, endAngle]
  );
  const ringStep = (outerRadius - innerRadius) / Math.max(1, binCount);
  const ringGapPx = ringStep * Math.min(0.95, Math.max(0, ringGap));
  const ringBand = useCallback(
    (i: number) => ({
      inner: innerRadius + i * ringStep + ringGapPx / 2,
      outer: innerRadius + (i + 1) * ringStep - ringGapPx / 2,
    }),
    [innerRadius, ringStep, ringGapPx]
  );

  // At rest the scrubber marks "now": the trailing edge of the now bin.
  const restAngle =
    trackNow && orientation === "radial"
      ? binStartAngle(nowIndex + 1)
      : (binAngles.at(-1) ?? startAngle);

  const activeIndex = useSharedValue(-1);
  const activeSeries = useSharedValue(-1);
  const touchOpacity = useSharedValue(0);
  const crosshairAngle = useSharedValue(restAngle);

  // Layout read by the gesture worklet.
  const geometryFor = () => ({
    cx,
    cy,
    startAngle,
    endAngle,
    binAngles,
    full: isFullCircle,
    restAngle,
    trackNow: trackNow && orientation === "radial",
    angular: orientation === "angular",
    innerRadius,
    ringStep,
    legendTop: legendLayout ? legendTop : Number.POSITIVE_INFINITY,
    legendItems: legendLayout
      ? legendLayout.items.map((it) => ({
          x0: it.x,
          x1: it.x + it.width,
          y0: legendTop + it.y,
          y1: legendTop + it.y + legendLayout.rowHeight,
        }))
      : [],
  });
  const geometry = useSharedValue(geometryFor());
  useEffect(() => {
    geometry.value = geometryFor();
    if (activeIndex.value < 0) {
      crosshairAngle.value = restAngle;
    }
  }, [
    geometry,
    cx,
    cy,
    startAngle,
    endAngle,
    binAngles,
    isFullCircle,
    restAngle,
    trackNow,
    orientation,
    innerRadius,
    ringStep,
    legendLayout,
    legendTop,
  ]);

  const onIndexRef = useRef(onActiveIndexChange);
  onIndexRef.current = onActiveIndexChange;
  const notify = useCallback((index: number) => {
    onIndexRef.current?.(index < 0 ? null : index);
  }, []);

  const fadeMs = reducedMotion ? 0 : 150;
  const instant = reducedMotion;

  const locate = (x: number, y: number, jump: boolean) => {
    "worklet";
    const g = geometry.value;
    const n = g.binAngles.length;
    if (n === 0) {
      return;
    }
    let bin = -1;
    if (g.angular) {
      // One ring per bin: pick by distance from the centre.
      const r = Math.hypot(x - g.cx, y - g.cy);
      bin = Math.min(
        n - 1,
        Math.max(
          0,
          Math.floor((r - g.innerRadius) / Math.max(1e-6, g.ringStep))
        )
      );
    } else {
      const angle = cartesianToAngle(x - g.cx, y - g.cy);
      const fraction = radialArcFraction(angle, g.startAngle, g.endAngle);
      if (fraction === null) {
        return;
      }
      bin = Math.min(n - 1, Math.floor(fraction * n));
    }
    if (bin === activeIndex.value && !jump) {
      return;
    }
    activeIndex.value = bin;
    const target = g.binAngles[bin] ?? 0;
    // From "now" the crosshair springs to the bin rather than jumping.
    if ((jump && !g.trackNow) || instant) {
      crosshairAngle.value = target;
    } else {
      // Full circles take the short way round.
      const next = g.full
        ? shortestAngle(crosshairAngle.value, target)
        : target;
      crosshairAngle.value = withSpring(next, RADIAL_CROSSHAIR_SPRING);
    }
    scheduleOnRN(notify, bin);
  };

  const pickSeries = (x: number, y: number) => {
    "worklet";
    const items = geometry.value.legendItems;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (
        it &&
        x >= it.x0 - 6 &&
        x <= it.x1 + 6 &&
        y >= it.y0 - 6 &&
        y <= it.y1 + 6
      ) {
        activeSeries.value = i;
        return;
      }
    }
  };

  const pan = usePanGesture({
    // Start with a sideways drag (vertical drags scroll the page), then
    // move freely around the ring.
    maxPointers: 1,
    activeOffsetX: [-6, 6],
    failOffsetY: [-12, 12],
    onBegin: (e) => {
      "worklet";
      // Pressing a legend item isolates its series.
      if (e.y >= geometry.value.legendTop) {
        pickSeries(e.x, e.y);
        return;
      }
      locate(e.x, e.y, touchOpacity.value === 0);
      touchOpacity.value = withTiming(1, {
        duration: fadeMs,
        easing: EASE_IN_OUT,
      });
    },
    onUpdate: (e) => {
      "worklet";
      if (activeSeries.value >= 0) {
        pickSeries(e.x, e.y);
        return;
      }
      locate(e.x, e.y, false);
    },
    onFinalize: () => {
      "worklet";
      if (activeSeries.value >= 0) {
        activeSeries.value = -1;
        return;
      }
      const g = geometry.value;
      if (g.trackNow) {
        crosshairAngle.value = instant
          ? g.restAngle
          : withSpring(
              g.full
                ? shortestAngle(crosshairAngle.value, g.restAngle)
                : g.restAngle,
              RADIAL_CROSSHAIR_SPRING
            );
      }
      touchOpacity.value = withTiming(0, {
        duration: fadeMs,
        easing: EASE_IN_OUT,
      });
      activeIndex.value = -1;
      scheduleOnRN(notify, -1);
    },
  });

  const onLayout = useCallback((e: LayoutChangeEvent) => {
    setWidth(Math.round(e.nativeEvent.layout.width));
  }, []);

  const ctx: RadialContextValue = {
    data,
    xDataKey,
    series,
    binCount,
    width,
    height,
    cx,
    cy,
    radius,
    layout,
    centerRadius,
    innerRadius,
    outerRadius,
    startAngle,
    endAngle,
    isFullCircle,
    binWidth,
    binAngles,
    binStartAngle,
    angleType,
    binLabels,
    minValue,
    maxValue,
    valueToRadius,
    totals,
    trackNow,
    nowIndex,
    futureBins,
    orientation,
    valueToAngle,
    ringBand,
    legendTop,
    legendHeight,
    theme,
    fonts,
    animate: animate && !reducedMotion,
    animationDuration,
    reducedMotion,
    activeIndex,
    touchOpacity,
    crosshairAngle,
    activeSeries,
  };

  return (
    <View
      onLayout={onLayout}
      // Reserve roughly the final height before the first layout.
      style={[
        width > 0
          ? { width: "100%", height }
          : { width: "100%", aspectRatio: spanX / (spanY + 0.12) },
        style,
      ]}
    >
      {width > 10 && radius > 0 ? (
        <GestureDetector gesture={pan}>
          <Canvas style={{ width, height }}>
            {/* Context doesn't cross the Skia reconciler, so re-provide it. */}
            <RadialContext.Provider value={ctx}>
              {children}
            </RadialContext.Provider>
          </Canvas>
        </GestureDetector>
      ) : null}
    </View>
  );
}

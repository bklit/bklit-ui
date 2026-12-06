import { Canvas, Group, matchFont } from "@shopify/react-native-skia";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  type LayoutChangeEvent,
  Platform,
  type StyleProp,
  StyleSheet,
  Text,
  useColorScheme,
  View,
  type ViewStyle,
} from "react-native";
import {
  Easing,
  type SharedValue,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import {
  GaugeNeedle,
  GaugeNotches,
  GaugeProgressRing,
  GaugeRuler,
  GaugeSolidArc,
  GaugeZoneBands,
} from "./gauge-dial";
import {
  type ArcLayout,
  arcNotches,
  clamp01,
  computeArcLayout,
  DEFAULT_ACTIVE_FILL_OPACITY,
  DEFAULT_ACTIVE_GRADIENT,
  DEFAULT_INACTIVE_FILL_OPACITY,
  DEFAULT_LINEAR_GAUGE_HEIGHT,
  type GaugeArcStyle,
  type GaugeNeedleOptions,
  type GaugeNeedleVariant,
  type GaugeProgressRingOptions,
  type GaugeRulerOptions,
  type GaugeZone,
  type GaugeZoneDisplay,
  interpolateHex,
  linearNotches,
  type NotchQuad,
  notchPath,
  resolveNeedle,
  resolveOption,
  rulerFontSize,
  zoneColorAt,
} from "./gauge-geometry";
import { type NumberFlowAlign, NumberFlowView } from "./number-flow";
import { type ChartTheme, darkChartTheme, lightChartTheme } from "./theme";

export type {
  GaugeArcStyle,
  GaugeNeedleOptions,
  GaugeNeedleVariant,
  GaugeProgressRingOptions,
  GaugeRulerOptions,
  GaugeZone,
  GaugeZoneDisplay,
} from "./gauge-geometry";

export type GaugeOrientation = "arc" | "linear";
export type GaugeLabelPlacement = "top" | "bottom" | "left" | "right";
export type GaugeLabelAlign = "start" | "center" | "end";

export interface GaugeProps {
  /** Fill level 0–100. */
  value: number;
  /** Arc (default) or a horizontal notch track. */
  orientation?: GaugeOrientation;
  /** Default: 40. */
  totalNotches?: number;
  /** Percent of the track reserved for gaps between notches. Default: 25. */
  spacing?: number;
  notchCornerRadius?: number;
  /** `true` = rectangular notches; `false` = tapered. Default: arc false, linear true. */
  uniformWidth?: boolean;
  /** Degrees, 0 = 3 o'clock, clockwise. Defaults: 135 → 405. */
  startAngle?: number;
  endAngle?: number;
  /** Fill along a gradient (`activeGradient`, else theme primary → chart-5). */
  useGradient?: boolean;
  activeGradient?: readonly [string, string];
  inactiveGradient?: readonly [string, string];
  /** Centre statistic; omit to hide the label. */
  centerValue?: number;
  /** Default: "Total". */
  defaultLabel?: string;
  prefix?: string;
  suffix?: string;
  /** Format the label value. Default: en-US integer. */
  formatValue?: (value: number) => string;
  /** Linear only. Default: "top". */
  labelPlacement?: GaugeLabelPlacement;
  /** Linear only. Default: "start". */
  labelAlign?: GaugeLabelAlign;
  inactiveFill?: string;
  activeFill?: string;
  /** Default: 0.8. */
  inactiveFillOpacity?: number;
  /** Default: 1. */
  activeFillOpacity?: number;
  /** Notch depth, percent of the default. Default: 100. */
  notchLengthPercent?: number;
  /** Linear only: notch width as % of each slot. Default: 80. */
  notchWidthPercent?: number;
  /** Arc: fixed height (default 16:21 of the width, max 560 wide). Linear: track height. */
  height?: number;
  /** Arc only: ticks inside (or outside) the track, lit up to the value. */
  ruler?: boolean | GaugeRulerOptions;
  /** Arc only: pointer that sweeps to the value. */
  needle?: boolean | GaugeNeedleVariant | GaugeNeedleOptions;
  /** Arc only. Default: "notches". */
  arcStyle?: GaugeArcStyle;
  /** Arc only: solid stroke as a fraction of size. Default: 0.035. */
  arcThickness?: number;
  /** Arc only: coloured ranges (0–100). */
  zones?: readonly GaugeZone[];
  /** Default: "band". */
  zoneDisplay?: GaugeZoneDisplay;
  /** Arc only: thin value ring around the track. */
  progressRing?: boolean | GaugeProgressRingOptions;
  /** Sweep duration in ms (critically damped spring). Default: 900. */
  sweepDuration?: number;
  /** Scales the delay before the first sweep (0.25–2.5). Default: 1. */
  enterStaggerScale?: number;
  theme?: Partial<ChartTheme>;
  style?: StyleProp<ViewStyle>;
}

/** Web: track fades in (0.45s), then the fill sweeps after 0.12s. */
const TRACK_ENTER_MS = 450;
const TRACK_EASE = Easing.bezier(0.23, 1, 0.32, 1);
const FILL_ENTER_DELAY_MS = 120;
const ARC_ASPECT = 21 / 16;
const ARC_MAX_WIDTH = 560;

const fontFamily = Platform.select({
  ios: "Helvetica Neue",
  default: "sans-serif",
});

const defaultFormat = (v: number) => Math.round(v).toLocaleString("en-US");

/** Shared value that springs to `target`: from 0 after a delay on mount, then from wherever it is. */
function useSweep(
  target: number,
  instant: boolean,
  duration: number,
  enterDelay: number
): SharedValue<number> {
  const v = useSharedValue(instant ? target : 0);
  const entered = useRef(false);
  useEffect(() => {
    if (instant) {
      v.value = target;
      entered.current = true;
      return;
    }
    const spring = withSpring(target, { duration, dampingRatio: 1 });
    v.value = entered.current ? spring : withDelay(enterDelay, spring);
    entered.current = true;
  }, [target, instant, duration, enterDelay, v]);
  return v;
}

interface FillColors {
  bg: string[];
  active: string[];
  /** Solid-arc fill colour and optional gradient. */
  solid: string;
  solidGradient?: readonly [string, string];
}

function resolveFills({
  count,
  theme,
  useGradient,
  activeGradient,
  inactiveGradient,
  inactiveFill,
  activeFill,
  zoneFill,
  linear,
}: {
  count: number;
  theme: ChartTheme;
  useGradient: boolean;
  activeGradient?: readonly [string, string];
  inactiveGradient?: readonly [string, string];
  inactiveFill?: string;
  activeFill?: string;
  zoneFill?: readonly GaugeZone[];
  linear: boolean;
}): FillColors {
  const track = theme.tooltipBorder;
  const palette = useGradient && activeGradient === undefined;
  const a0 = palette
    ? theme.linePrimary
    : (activeGradient?.[0] ?? DEFAULT_ACTIVE_GRADIENT[0]);
  const a1 = palette
    ? theme.chart5
    : (activeGradient?.[1] ?? DEFAULT_ACTIVE_GRADIENT[1]);
  const i0 = inactiveGradient?.[0] ?? a0;
  const i1 = inactiveGradient?.[1] ?? a1;
  const denom = Math.max(1, count - 1);
  const bgAt = (t: number) => {
    if (inactiveFill) {
      return inactiveFill;
    }
    if (palette) {
      return linear ? theme.linePrimary : track;
    }
    return useGradient ? interpolateHex(i0, i1, t) : track;
  };
  const activeAt = (i: number, t: number) =>
    zoneColorAt(zoneFill, (i + 0.5) / Math.max(1, count)) ??
    activeFill ??
    (useGradient ? interpolateHex(a0, a1, t) : theme.linePrimary);
  const bg: string[] = [];
  const active: string[] = [];
  for (let i = 0; i < count; i++) {
    bg.push(bgAt(i / denom));
    active.push(activeAt(i, i / denom));
  }
  const gradientSolid = useGradient && !activeFill;
  return {
    bg,
    active,
    solid: activeFill || theme.linePrimary,
    solidGradient: gradientSolid ? [a0, a1] : undefined,
  };
}

/**
 * Notched (or solid) gauge on a Skia canvas: the track fades in, then the
 * fill sweeps to `value` on a critically damped spring, and re-sweeps from
 * where it is when `value` changes.
 */
export function Gauge(props: GaugeProps) {
  const { orientation = "arc", theme: themeOverride, style } = props;
  const scheme = useColorScheme();
  const theme = useMemo(
    () => ({
      ...(scheme === "dark" ? darkChartTheme : lightChartTheme),
      ...themeOverride,
    }),
    [scheme, themeOverride]
  );
  const [width, setWidth] = useState(0);
  const onLayout = (e: LayoutChangeEvent) =>
    setWidth(Math.round(e.nativeEvent.layout.width));

  if (orientation === "linear") {
    return <LinearGauge {...props} style={style} theme={theme} />;
  }
  const arcWidth = Math.min(width, ARC_MAX_WIDTH);
  const height = props.height ?? arcWidth / ARC_ASPECT;
  return (
    <View
      onLayout={onLayout}
      style={[
        { width: "100%", alignItems: "center" },
        props.height === undefined
          ? { aspectRatio: ARC_ASPECT, maxHeight: ARC_MAX_WIDTH / ARC_ASPECT }
          : { height: props.height },
        style,
      ]}
    >
      {arcWidth > 0 && height > 0 ? (
        <ArcGauge {...props} height={height} theme={theme} width={arcWidth} />
      ) : null}
    </View>
  );
}

type ResolvedProps = Omit<GaugeProps, "theme"> & { theme: ChartTheme };

function useGaugeMotion(
  value: number,
  activeNotches: number,
  sweepDuration: number,
  enterStaggerScale: number
) {
  const reducedMotion = useReducedMotion();
  const enterDelay =
    FILL_ENTER_DELAY_MS * Math.max(0.25, Math.min(2.5, enterStaggerScale));
  const fillProgress = useSweep(
    activeNotches,
    reducedMotion,
    sweepDuration,
    enterDelay
  );
  const valueProgress = useSweep(
    clamp01(value / 100),
    reducedMotion,
    sweepDuration,
    enterDelay
  );
  const trackEnter = useSharedValue(reducedMotion ? 1 : 0);
  // Mount only: replays remount the gauge.
  useEffect(() => {
    if (!reducedMotion) {
      trackEnter.value = withTiming(1, {
        duration: TRACK_ENTER_MS,
        easing: TRACK_EASE,
      });
    }
  }, []);
  return { fillProgress, valueProgress, trackEnter, reducedMotion };
}

function ArcGauge({
  value,
  totalNotches = 40,
  spacing = 25,
  notchCornerRadius = 0,
  uniformWidth = false,
  startAngle = 135,
  endAngle = 405,
  useGradient = false,
  activeGradient,
  inactiveGradient,
  centerValue,
  defaultLabel = "Total",
  prefix = "",
  suffix = "",
  formatValue = defaultFormat,
  inactiveFill,
  activeFill,
  inactiveFillOpacity = DEFAULT_INACTIVE_FILL_OPACITY,
  activeFillOpacity = DEFAULT_ACTIVE_FILL_OPACITY,
  notchLengthPercent = 100,
  ruler,
  needle,
  arcStyle = "notches",
  arcThickness = 0.035,
  zones,
  zoneDisplay = "band",
  progressRing,
  sweepDuration = 900,
  enterStaggerScale = 1,
  theme,
  width,
  height,
}: ResolvedProps & { width: number; height: number }) {
  const size = Math.min(width, height);
  const cx = width / 2;
  const cy = height / 2;
  const rulerOptions = resolveOption(ruler);
  const needleOptions = resolveNeedle(needle);
  const ringOptions = resolveOption(progressRing);
  const layout: ArcLayout = computeArcLayout({
    size,
    ruler: rulerOptions,
    ring: ringOptions,
    zones,
    zoneDisplay,
    notchLengthPercent,
    arcStyle,
    arcThickness,
    needleTip: needleOptions?.tip,
  });

  const notchCount = arcStyle === "notches" ? totalNotches : 0;
  const activeNotches =
    arcStyle === "notches" ? Math.round((value / 100) * totalNotches) : 0;
  const motion = useGaugeMotion(
    value,
    activeNotches,
    sweepDuration,
    enterStaggerScale
  );

  const paths = useMemo(
    () =>
      arcNotches({
        cx,
        cy,
        count: notchCount,
        spacing,
        startAngle,
        endAngle,
        outerRadius: layout.outerRadius,
        innerRadius: layout.innerRadius,
        notchLength: layout.notchLength,
        uniformWidth,
      }).map((q: NotchQuad) =>
        notchPath(q, notchCornerRadius, layout.notchLength)
      ),
    [
      cx,
      cy,
      notchCount,
      spacing,
      startAngle,
      endAngle,
      layout.outerRadius,
      layout.innerRadius,
      layout.notchLength,
      uniformWidth,
      notchCornerRadius,
    ]
  );

  const fills = useMemo(
    () =>
      resolveFills({
        count: notchCount,
        theme,
        useGradient,
        activeGradient,
        inactiveGradient,
        inactiveFill,
        activeFill,
        zoneFill: layout.zoneFill,
        linear: false,
      }),
    [
      notchCount,
      theme,
      useGradient,
      activeGradient,
      inactiveGradient,
      inactiveFill,
      activeFill,
      layout.zoneFill,
    ]
  );

  const font = useMemo(
    () =>
      matchFont({
        fontFamily,
        fontSize: rulerFontSize(size),
        fontWeight: "500",
      }),
    [size]
  );
  const trackColor = inactiveFill ?? theme.tooltipBorder;

  return (
    <View style={{ width, height }}>
      <Canvas style={{ width, height }}>
        {arcStyle === "notches" ? (
          <GaugeNotches
            activeColors={fills.active}
            activeOpacity={activeFillOpacity}
            bgColors={fills.bg}
            bgOpacity={inactiveFillOpacity}
            fillProgress={motion.fillProgress}
            paths={paths}
            trackOpacity={motion.trackEnter}
          />
        ) : null}
        {arcStyle === "solid" ? (
          <GaugeSolidArc
            cx={cx}
            cy={cy}
            endAngle={endAngle}
            fill={fills.solid}
            fillOpacity={activeFillOpacity}
            gradient={fills.solidGradient}
            progress={motion.valueProgress}
            radius={layout.outerRadius - layout.solidThickness / 2}
            startAngle={startAngle}
            thickness={layout.solidThickness}
            trackAlpha={inactiveFillOpacity}
            trackColor={trackColor}
            trackOpacity={motion.trackEnter}
            zones={layout.zoneFill}
          />
        ) : null}
        <Group>
          {ringOptions ? (
            <GaugeProgressRing
              color={ringOptions.color ?? theme.linePrimary}
              cx={cx}
              cy={cy}
              endAngle={endAngle}
              enter={motion.trackEnter}
              progress={motion.valueProgress}
              radius={layout.ringRadius}
              startAngle={startAngle}
              trackAlpha={ringOptions.trackOpacity ?? 0.35}
              trackColor={ringOptions.trackColor ?? theme.tooltipMuted}
              width={layout.ringWidth}
            />
          ) : null}
          {layout.showZoneBand && zones ? (
            <GaugeZoneBands
              cx={cx}
              cy={cy}
              endAngle={endAngle}
              opacity={motion.trackEnter}
              radius={layout.zoneBandRadius}
              size={size}
              startAngle={startAngle}
              zones={zones}
            />
          ) : null}
          {rulerOptions ? (
            <GaugeRuler
              anchorRadius={
                layout.rulerOutside
                  ? layout.outsideRulerAnchor
                  : layout.innerRadius
              }
              cx={cx}
              cy={cy}
              defaultColor={theme.foreground}
              endAngle={endAngle}
              enter={motion.trackEnter}
              font={font}
              options={rulerOptions}
              progress={motion.valueProgress}
              size={size}
              startAngle={startAngle}
            />
          ) : null}
          {needleOptions ? (
            <GaugeNeedle
              cx={cx}
              cy={cy}
              defaultColor={theme.foreground}
              endAngle={endAngle}
              options={needleOptions}
              pivotHole={theme.tooltipBackground}
              progress={motion.valueProgress}
              reach={layout.needleReach}
              startAngle={startAngle}
            />
          ) : null}
        </Group>
      </Canvas>
      {centerValue == null ? null : (
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            styles.center,
            { paddingTop: size * 0.08 },
          ]}
        >
          <NumberFlowView
            align="center"
            color={theme.foreground}
            fontSize={Math.max(22, Math.round(size * 0.13))}
            format={formatValue}
            prefix={prefix}
            suffix={suffix}
            value={centerValue}
          />
          <Text style={[styles.label, { color: theme.tooltipMuted }]}>
            {defaultLabel}
          </Text>
        </View>
      )}
    </View>
  );
}

/** Roll toward the label's alignment edge as the width changes. */
const LINEAR_FLOW_ALIGN: Record<GaugeLabelAlign, NumberFlowAlign> = {
  start: "left",
  center: "center",
  end: "right",
};

const ALIGN: Record<GaugeLabelAlign, "flex-start" | "center" | "flex-end"> = {
  start: "flex-start",
  center: "center",
  end: "flex-end",
};

function LinearGauge({
  value,
  totalNotches = 40,
  spacing = 25,
  notchCornerRadius = 0,
  uniformWidth = true,
  useGradient = false,
  activeGradient,
  inactiveGradient,
  centerValue,
  defaultLabel = "Total",
  prefix = "",
  suffix = "",
  formatValue = defaultFormat,
  labelPlacement = "top",
  labelAlign = "start",
  inactiveFill,
  activeFill,
  inactiveFillOpacity = DEFAULT_INACTIVE_FILL_OPACITY,
  activeFillOpacity = DEFAULT_ACTIVE_FILL_OPACITY,
  notchLengthPercent = 100,
  notchWidthPercent = 80,
  height = DEFAULT_LINEAR_GAUGE_HEIGHT,
  sweepDuration = 900,
  enterStaggerScale = 1,
  theme,
  style,
}: ResolvedProps) {
  const [width, setWidth] = useState(0);
  const activeNotches = Math.round((value / 100) * totalNotches);
  const motion = useGaugeMotion(
    value,
    activeNotches,
    sweepDuration,
    enterStaggerScale
  );
  const paths = useMemo(() => {
    if (width <= 0) {
      return [];
    }
    const { quads, depth } = linearNotches({
      width,
      height,
      count: totalNotches,
      spacing,
      notchLengthPercent,
      notchWidthPercent,
      uniformWidth,
    });
    return quads.map((q) => notchPath(q, notchCornerRadius, depth));
  }, [
    width,
    height,
    totalNotches,
    spacing,
    notchLengthPercent,
    notchWidthPercent,
    uniformWidth,
    notchCornerRadius,
  ]);
  const fills = useMemo(
    () =>
      resolveFills({
        count: totalNotches,
        theme,
        useGradient,
        activeGradient,
        inactiveGradient,
        inactiveFill,
        activeFill,
        linear: true,
      }),
    [
      totalNotches,
      theme,
      useGradient,
      activeGradient,
      inactiveGradient,
      inactiveFill,
      activeFill,
    ]
  );

  const horizontal = labelPlacement === "left" || labelPlacement === "right";
  const label =
    centerValue == null ? null : (
      <View
        style={{
          alignItems: horizontal ? undefined : ALIGN[labelAlign],
          justifyContent: horizontal ? ALIGN[labelAlign] : undefined,
        }}
      >
        <NumberFlowView
          align={LINEAR_FLOW_ALIGN[labelAlign]}
          color={theme.foreground}
          fontSize={22}
          format={formatValue}
          prefix={prefix}
          suffix={suffix}
          value={centerValue}
        />
        <Text style={[styles.label, { color: theme.tooltipMuted }]}>
          {defaultLabel}
        </Text>
      </View>
    );
  const labelFirst = labelPlacement === "top" || labelPlacement === "left";

  return (
    <View
      style={[
        {
          width: "100%",
          flexDirection: horizontal ? "row" : "column",
          alignItems: horizontal ? "center" : "stretch",
          gap: 10,
        },
        style,
      ]}
    >
      {labelFirst ? label : null}
      <View
        onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}
        style={{ flex: horizontal ? 1 : undefined, height }}
      >
        {width > 0 ? (
          <Canvas style={{ width, height }}>
            <GaugeNotches
              activeColors={fills.active}
              activeOpacity={activeFillOpacity}
              bgColors={fills.bg}
              bgOpacity={inactiveFillOpacity}
              fillProgress={motion.fillProgress}
              paths={paths}
              trackOpacity={motion.trackEnter}
            />
          </Canvas>
        ) : null}
      </View>
      {labelFirst ? null : label}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: "center", justifyContent: "center" },
  label: { fontSize: 12, fontWeight: "500", marginTop: 2 },
});

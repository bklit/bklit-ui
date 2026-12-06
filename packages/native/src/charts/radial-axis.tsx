import {
  Circle,
  Group,
  Path,
  RadialGradient,
  type SkFont,
  Skia,
  Text,
  vec,
} from "@shopify/react-native-skia";
import { scaleLinear } from "d3-scale";
import { useEffect, useMemo } from "react";
import {
  type SharedValue,
  useAnimatedReaction,
  useDerivedValue,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { EASE_IN_OUT, EASE_OUT, ENTER_FADE_MS } from "./motion";
import { RADIAL_DIM_MS, useRadialChart } from "./radial-context";
import { arcPath, polarPoint } from "./radial-geometry";
import { withAlpha } from "./theme";

export interface RadialAxisProps {
  /** Centre circle with a thin stroke. Default: true. */
  showCircle?: boolean;
  /** Faint radial-gradient fill inside the centre circle. Default: false. */
  centerGradient?: boolean;
  /** Ticks just outside the centre circle. Default: 24 for clock charts, else 0. */
  tickCount?: number;
  /** Every n-th tick is long. Default: 6. */
  majorTickEvery?: number;
  /** Labels spaced evenly from the start angle, or `false` to hide. */
  labels?: string[] | false;
  /** Default: theme label. */
  labelColor?: string;
  /** Circle / tick / grid colour. Default: theme foreground. */
  stroke?: string;
  /** Label radius as a fraction of the chart radius. Default: `layout.axisLabel`. */
  labelRadius?: number;
  /** Band charts: label every n-th category. Default: 1. */
  labelEvery?: number;
  /** Band charts: format `datum[xDataKey]`. */
  labelFormat?: (value: unknown, index: number) => string;
  /** Spokes across the value band at every bin edge. Default: false. */
  angleGrid?: boolean;
  /** Value rings: a tick count hint or explicit values. Default: none. */
  valueTicks?: number | number[];
  /** Default: en-US number. */
  valueTickFormat?: (value: number) => string;
  /** Default: true. */
  showValueLabels?: boolean;
  /** Angle (degrees) of the value labels. Default: the start angle. */
  valueLabelAngle?: number;
  /** Grid ring / spoke opacity. Default: 0.12. */
  gridOpacity?: number;
}

const CLOCK_LABELS = ["00", "06", "12", "18"];

/** Centre circle, ticks, value rings, spokes and bin labels. Fades in. */
export function RadialAxis({
  showCircle = true,
  centerGradient = false,
  tickCount,
  majorTickEvery = 6,
  labels: labelsProp,
  labelColor,
  stroke,
  labelRadius,
  labelEvery = 1,
  labelFormat,
  angleGrid = false,
  valueTicks,
  valueTickFormat = (v) => v.toLocaleString("en-US"),
  showValueLabels = true,
  valueLabelAngle,
  gridOpacity = 0.12,
}: RadialAxisProps) {
  const {
    data,
    xDataKey,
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
    binCount,
    binStartAngle,
    binAngles,
    angleType,
    minValue,
    maxValue,
    valueToRadius,
    theme,
    fonts,
    animate,
    activeIndex,
    touchOpacity,
  } = useRadialChart();
  const color = stroke ?? theme.foreground;
  const muted = labelColor ?? theme.label;
  const clockLike = angleType === "clock" || angleType === "time";
  const ticks = tickCount ?? (clockLike ? 24 : 0);
  const span = endAngle - startAngle;

  const tickPath = useMemo(() => {
    const b = Skia.PathBuilder.Make();
    for (let i = 0; i < ticks; i++) {
      const a = startAngle + (i / ticks) * span;
      const outer =
        i % majorTickEvery === 0
          ? layout.tickMajorOuter
          : layout.tickMinorOuter;
      const p0 = polarPoint(cx, cy, a, radius * layout.tickInner);
      const p1 = polarPoint(cx, cy, a, radius * outer);
      b.moveTo(p0.x, p0.y);
      b.lineTo(p1.x, p1.y);
    }
    return b.build();
  }, [ticks, startAngle, span, majorTickEvery, layout, cx, cy, radius]);

  const values = useMemo(() => {
    if (valueTicks === undefined) {
      return [];
    }
    if (Array.isArray(valueTicks)) {
      return valueTicks;
    }
    return scaleLinear()
      .domain([minValue, maxValue])
      .ticks(valueTicks)
      .filter((v) => v > minValue);
  }, [valueTicks, minValue, maxValue]);

  const gridPath = useMemo(() => {
    const b = Skia.PathBuilder.Make();
    for (const v of values) {
      b.addPath(arcPath(cx, cy, valueToRadius(v), startAngle, endAngle));
    }
    if (angleGrid) {
      const edges = isFullCircle ? binCount : binCount + 1;
      for (let i = 0; i < edges; i++) {
        const a = binStartAngle(i);
        const p0 = polarPoint(cx, cy, a, innerRadius);
        const p1 = polarPoint(cx, cy, a, outerRadius);
        b.moveTo(p0.x, p0.y);
        b.lineTo(p1.x, p1.y);
      }
    }
    return b.build();
  }, [
    values,
    angleGrid,
    cx,
    cy,
    valueToRadius,
    startAngle,
    endAngle,
    isFullCircle,
    binCount,
    binStartAngle,
    innerRadius,
    outerRadius,
  ]);

  // Bin labels: explicit list (evenly spaced), clock quarters, or categories.
  const binLabels = useMemo(() => {
    const r = radius * (labelRadius ?? layout.axisLabel);
    const place = (text: string, angle: number, bin: number) => {
      const p = polarPoint(cx, cy, angle, r);
      return {
        key: `${bin}-${text}`,
        text,
        bin,
        x: p.x - fonts.mono.getTextWidth(text) / 2,
        y: p.y + fonts.mono.getSize() * 0.35,
      };
    };
    if (labelsProp === false) {
      return [];
    }
    const even = (list: string[]) => {
      const steps = isFullCircle ? list.length : Math.max(1, list.length - 1);
      return list.map((text, i) =>
        place(text, startAngle + (i / steps) * span, -1)
      );
    };
    if (labelsProp) {
      return even(labelsProp);
    }
    if (clockLike) {
      return even(CLOCK_LABELS);
    }
    return data
      .map((d, i) =>
        i % labelEvery === 0
          ? place(
              labelFormat
                ? labelFormat(d[xDataKey], i)
                : String(d[xDataKey] ?? ""),
              binAngles[i] ?? 0,
              i
            )
          : null
      )
      .filter((l) => l !== null);
  }, [
    labelsProp,
    angleType,
    data,
    xDataKey,
    labelEvery,
    labelFormat,
    binAngles,
    isFullCircle,
    startAngle,
    span,
    radius,
    labelRadius,
    layout.axisLabel,
    cx,
    cy,
    fonts.label,
  ]);

  const valueLabels = useMemo(() => {
    if (!showValueLabels) {
      return [];
    }
    const angle =
      valueLabelAngle === undefined
        ? startAngle
        : (valueLabelAngle * Math.PI) / 180;
    return values.map((v) => {
      const p = polarPoint(cx, cy, angle, valueToRadius(v));
      const text = valueTickFormat(v);
      return {
        text,
        x: p.x + 3,
        y: p.y - 3,
      };
    });
  }, [
    showValueLabels,
    valueLabelAngle,
    startAngle,
    values,
    cx,
    cy,
    valueToRadius,
    valueTickFormat,
  ]);

  const opacity = useSharedValue(animate ? 0 : 1);
  useEffect(() => {
    if (animate) {
      opacity.value = withTiming(1, {
        duration: ENTER_FADE_MS,
        easing: EASE_OUT,
      });
    }
  }, [animate, opacity]);

  const circleColors = useMemo(
    () => [withAlpha(color, 0), withAlpha(color, 0.06)],
    [color]
  );

  return (
    <Group opacity={opacity}>
      {showCircle ? (
        <>
          {centerGradient ? (
            <Circle cx={cx} cy={cy} r={centerRadius}>
              <RadialGradient
                c={vec(cx, cy)}
                colors={circleColors}
                r={centerRadius}
              />
            </Circle>
          ) : null}
          <Circle
            color={color}
            cx={cx}
            cy={cy}
            opacity={0.2}
            r={centerRadius}
            strokeWidth={1}
            style="stroke"
          />
        </>
      ) : null}
      {ticks > 0 ? (
        <Path
          color={color}
          opacity={0.35}
          path={tickPath}
          strokeWidth={1}
          style="stroke"
        />
      ) : null}
      <Path
        color={color}
        opacity={gridOpacity}
        path={gridPath}
        strokeWidth={1}
        style="stroke"
      />
      {valueLabels.map((l) => (
        <Text
          color={muted}
          font={fonts.tick}
          key={l.text}
          text={l.text}
          x={l.x}
          y={l.y}
        />
      ))}
      {binLabels.map((l) => (
        <BinLabel
          activeColor={theme.foreground}
          activeIndex={activeIndex}
          bin={l.bin}
          color={muted}
          font={fonts.mono}
          key={l.key}
          text={l.text}
          touchOpacity={touchOpacity}
          x={l.x}
          y={l.y}
        />
      ))}
    </Group>
  );
}

/** Category label; the scrubbed bin's label turns strong. */
function BinLabel({
  text,
  x,
  y,
  bin,
  font,
  color,
  activeColor,
  activeIndex,
  touchOpacity,
}: {
  text: string;
  x: number;
  y: number;
  bin: number;
  font: SkFont;
  color: string;
  activeColor: string;
  activeIndex: SharedValue<number>;
  touchOpacity: SharedValue<number>;
}) {
  const strong = useSharedValue(0);
  useAnimatedReaction(
    () =>
      bin >= 0 && touchOpacity.value > 0 && activeIndex.value === bin ? 1 : 0,
    (next, prev) => {
      if (next !== prev) {
        strong.value = withTiming(next, {
          duration: RADIAL_DIM_MS,
          easing: EASE_IN_OUT,
        });
      }
    }
  );
  const baseOpacity = useDerivedValue(() => 1 - strong.value);
  return (
    <>
      <Text
        color={color}
        font={font}
        opacity={baseOpacity}
        text={text}
        x={x}
        y={y}
      />
      <Text
        color={activeColor}
        font={font}
        opacity={strong}
        text={text}
        x={x}
        y={y}
      />
    </>
  );
}

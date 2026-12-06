import {
  Circle,
  Group,
  Rect,
  RoundedRect,
  Shadow,
  Text,
} from "@shopify/react-native-skia";
import { useMemo } from "react";
import {
  type SharedValue,
  useAnimatedReaction,
  useDerivedValue,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { useRadar } from "./radar-context";

export interface RadarTooltipProps {
  formatValue?: (value: number) => string;
}

// Same metrics as ChartTooltip's panel (web TooltipContent).
const PAD_X = 12;
const HEADER_H = 32;
const BODY_PAD_Y = 10;
const ROW_H = 18;
const ROW_GAP = 6;
const ROW_DOT = 8;
const LABEL_GAP = 8;
const VALUE_GAP = 24;
const MIN_WIDTH = 140;
const RADIUS = 12;
const INSET = 4;
/** Web tooltip-box spring. */
const PANEL_SPRING = { stiffness: 100, damping: 20, mass: 1 };

const defaultValue = (value: number) => value.toLocaleString("en-US");

/**
 * Panel for the touched axis: metric name, then every series' value, the
 * touched series in bold. Sits in the corner away from that axis.
 */
export function RadarTooltip({
  formatValue = defaultValue,
}: RadarTooltipProps) {
  const {
    data,
    metrics,
    size,
    cx,
    cy,
    getAngle,
    getColor,
    theme,
    fonts,
    activeIndex,
    activeMetric,
    touchOpacity,
  } = useRadar();

  const titles = useMemo(() => metrics.map((m) => m.label), [metrics]);
  const rows = useMemo(
    () =>
      data.map((d, s) => {
        const values = metrics.map((m) => formatValue(d.values[m.key] ?? 0));
        return {
          label: d.label,
          color: getColor(s),
          values,
          widths: values.map((v) => fonts.tooltipStrong.getTextWidth(v)),
        };
      }),
    [data, metrics, formatValue, getColor, fonts]
  );

  const width = useMemo(() => {
    const titleW = Math.max(
      0,
      ...titles.map((t) => fonts.tooltipStrong.getTextWidth(t))
    );
    const rowW = Math.max(
      0,
      ...rows.map(
        (r) =>
          ROW_DOT +
          LABEL_GAP +
          fonts.tooltipStrong.getTextWidth(r.label) +
          VALUE_GAP +
          Math.max(0, ...r.widths)
      )
    );
    return Math.ceil(Math.max(MIN_WIDTH, titleW + PAD_X * 2, rowW + PAD_X * 2));
  }, [titles, rows, fonts]);
  const height =
    HEADER_H +
    BODY_PAD_Y * 2 +
    rows.length * ROW_H +
    (rows.length - 1) * ROW_GAP;

  // Corner away from the touched axis, so the finger and vertex stay clear.
  const corners = useMemo(
    () =>
      metrics.map((_, i) => {
        const a = getAngle(i);
        const right = Math.cos(a) < -0.01;
        const bottom = Math.sin(a) < -0.01;
        return {
          x: right ? size - width - INSET : INSET,
          y: bottom ? size - height - INSET : INSET,
        };
      }),
    [metrics, getAngle, size, width, height]
  );
  const x = useSharedValue(INSET);
  const y = useSharedValue(INSET);
  useAnimatedReaction(
    () => activeMetric.value,
    (k, prev) => {
      const c = corners[k];
      if (k < 0 || !c) {
        return;
      }
      // Jump on first touch, spring when moving between corners.
      if (prev === null || prev < 0) {
        x.value = c.x;
        y.value = c.y;
      } else {
        x.value = withSpring(c.x, PANEL_SPRING);
        y.value = withSpring(c.y, PANEL_SPRING);
      }
    }
  );
  const transform = useDerivedValue(() => [
    { translateX: x.value },
    { translateY: y.value },
  ]);
  const title = useDerivedValue(() => titles[activeMetric.value] ?? "");

  if (cx <= 0 || cy <= 0 || rows.length === 0) {
    return null;
  }

  return (
    <Group opacity={touchOpacity} transform={transform}>
      <RoundedRect
        color={theme.tooltipBackground}
        height={height}
        r={RADIUS}
        width={width}
        x={0}
        y={0}
      >
        <Shadow blur={12} color="rgba(0,0,0,0.10)" dx={0} dy={4} />
      </RoundedRect>
      <RoundedRect
        color={theme.tooltipBorder}
        height={height - 1}
        r={RADIUS - 0.5}
        strokeWidth={1}
        style="stroke"
        width={width - 1}
        x={0.5}
        y={0.5}
      />
      <Text
        color={theme.tooltipForeground}
        font={fonts.tooltipStrong}
        text={title}
        x={PAD_X}
        y={HEADER_H / 2 + 4.5}
      />
      <Rect
        color={theme.tooltipBorder}
        height={1}
        width={width}
        x={0}
        y={HEADER_H}
      />
      {rows.map((r, s) => (
        <Row
          activeIndex={activeIndex}
          activeMetric={activeMetric}
          color={r.color}
          index={s}
          key={r.label}
          label={r.label}
          labelColor={theme.tooltipMuted}
          strongColor={theme.tooltipForeground}
          values={r.values}
          width={width}
          widths={r.widths}
          y={HEADER_H + BODY_PAD_Y + s * (ROW_H + ROW_GAP)}
        />
      ))}
    </Group>
  );
}

function Row({
  label,
  color,
  values,
  widths,
  index,
  width,
  y,
  labelColor,
  strongColor,
  activeIndex,
  activeMetric,
}: {
  label: string;
  color: string;
  values: string[];
  widths: number[];
  index: number;
  width: number;
  y: number;
  labelColor: string;
  strongColor: string;
  activeIndex: SharedValue<number>;
  activeMetric: SharedValue<number>;
}) {
  const { fonts } = useRadar();
  const value = useDerivedValue(() => values[activeMetric.value] ?? "");
  const valueX = useDerivedValue(
    () => width - PAD_X - (widths[activeMetric.value] ?? 0)
  );
  // Touched series: label in the strong colour.
  const isActive = useDerivedValue(() => (activeIndex.value === index ? 1 : 0));
  const muted = useDerivedValue(() => 1 - isActive.value);
  const baseline = y + ROW_H / 2 + 4.5;
  const labelX = PAD_X + ROW_DOT + LABEL_GAP;
  return (
    <>
      <Circle
        color={color}
        cx={PAD_X + ROW_DOT / 2}
        cy={y + ROW_H / 2}
        r={ROW_DOT / 2}
      />
      <Text
        color={labelColor}
        font={fonts.tooltip}
        opacity={muted}
        text={label}
        x={labelX}
        y={baseline}
      />
      <Text
        color={strongColor}
        font={fonts.tooltipStrong}
        opacity={isActive}
        text={label}
        x={labelX}
        y={baseline}
      />
      <Text
        color={strongColor}
        font={fonts.tooltipStrong}
        text={value}
        x={valueX}
        y={baseline}
      />
    </>
  );
}

import { Group, type SkFont, Text } from "@shopify/react-native-skia";
import { useMemo } from "react";
import { type SharedValue, useDerivedValue } from "react-native-reanimated";
import { NumberFlow } from "./number-flow";
import { radialNumberAt, useRadialChart } from "./radial-context";

/** What the centre is showing: rest (`index` null) or a scrubbed bin. */
export interface RadialCenterState {
  /** Scrubbed bin, or null at rest. */
  index: number | null;
  /** Scrubbed datum, or null at rest. */
  datum: Record<string, unknown> | null;
  /** Scrubbed bin's label (e.g. "09:15"), or null at rest. */
  label: string | null;
  /** True when the scrubbed bin is a future (ghost) bin. */
  isFuture: boolean;
  /** Per-series totals over every non-future bin. */
  totals: Record<string, number>;
  /** Per-series values of the scrubbed bin (0 when missing / at rest). */
  values: Record<string, number>;
}

/** Custom centre content for one state. */
export interface RadialCenterStat {
  value: number;
  /** Caption under the value, e.g. "merged by 16:30". */
  label?: string;
  /** Signed change, drawn green / red / muted ("+519"). `null` hides it. */
  delta?: number | null;
  /** Muted text after the delta, e.g. "vs yesterday". */
  deltaLabel?: string;
}

export interface RadialCenterProps {
  /** Label under the value at rest. Default: "Total". */
  defaultLabel?: string;
  /** Default: en-US integer. */
  formatValue?: (value: number) => string;
  /** Delta number format. Default: "+1,204" / "−1,204" / "±0". */
  formatDelta?: (delta: number) => string;
  prefix?: string;
  suffix?: string;
  /** Default: theme foreground. */
  valueColor?: string;
  /** Default: theme label. */
  labelColor?: string;
  /**
   * Full control over value, caption and delta per state (web `children`
   * render prop). Evaluated up front for rest and every bin.
   */
  stat?: (state: RadialCenterState) => RadialCenterStat;
}

const defaultFormat = (value: number) =>
  Math.round(value).toLocaleString("en-US");

/** Signed count with a true minus sign: "+128", "−1,204", "±0". */
function defaultDelta(delta: number): string {
  const rounded = Math.round(delta);
  if (rounded === 0) {
    return "±0";
  }
  return `${rounded < 0 ? "−" : "+"}${Math.abs(rounded).toLocaleString("en-US")}`;
}

const LABEL_GAP = 20;
const DELTA_GAP = 20;
const DELTA_SPACE = 5;

/**
 * Centre of a {@link RadialChart}: the sum of every series at rest (up to
 * "now") and the scrubbed bin's sum while touching. Pass `stat` for a custom
 * value, caption and coloured delta line.
 */
export function RadialCenter({
  defaultLabel = "Total",
  formatValue = defaultFormat,
  formatDelta = defaultDelta,
  prefix = "",
  suffix = "",
  valueColor,
  labelColor,
  stat,
}: RadialCenterProps) {
  const {
    data,
    series,
    totals,
    binLabels,
    futureBins,
    cx,
    cy,
    height,
    legendHeight,
    fonts,
    theme,
    activeIndex,
    touchOpacity,
  } = useRadialChart();

  // Slot 0 is rest; bin i is slot i + 1.
  const slots = useMemo(() => {
    const states: RadialCenterState[] = [null, ...data.map((_, i) => i)].map(
      (index) => {
        const datum = index === null ? null : (data[index] ?? null);
        const values: Record<string, number> = {};
        for (const s of series) {
          values[s.dataKey] = radialNumberAt(datum, s.dataKey) ?? 0;
        }
        return {
          index,
          datum,
          label: index === null ? null : (binLabels[index] ?? null),
          isFuture: index === null ? false : Boolean(futureBins[index]),
          totals,
          values,
        };
      }
    );
    return states.map((state): RadialCenterStat => {
      if (stat) {
        return stat(state);
      }
      const source = state.datum ? state.values : state.totals;
      return {
        value: Object.values(source).reduce((sum, v) => sum + v, 0),
        label: state.label ?? defaultLabel,
      };
    });
  }, [data, series, totals, binLabels, futureBins, stat, defaultLabel]);

  const texts = useMemo(() => {
    const values = slots.map(
      (s) => `${prefix}${formatValue(s.value)}${suffix}`
    );
    const labels = slots.map((s) => s.label ?? "");
    const deltas = slots.map((s) =>
      s.delta === null || s.delta === undefined ? "" : formatDelta(s.delta)
    );
    const deltaColors = slots.map((s) => {
      const d = Math.round(s.delta ?? 0);
      if (d > 0) {
        return theme.positive;
      }
      return d < 0 ? theme.negative : theme.label;
    });
    const deltaLabels = slots.map((s) =>
      s.delta === null || s.delta === undefined ? "" : (s.deltaLabel ?? "")
    );
    const deltaWidths = deltas.map((d) => fonts.centerDelta.getTextWidth(d));
    const deltaLabelWidths = deltaLabels.map((d) =>
      fonts.centerLabel.getTextWidth(d)
    );
    return {
      values,
      numbers: slots.map((s) => s.value),
      labels,
      labelWidths: labels.map((l) => fonts.centerLabel.getTextWidth(l)),
      deltas,
      deltaColors,
      deltaLabels,
      deltaWidths,
      deltaLabelWidths,
      hasDelta: deltas.some((d) => d !== ""),
    };
  }, [slots, prefix, suffix, formatValue, formatDelta, fonts, theme]);

  const slot = useDerivedValue(() =>
    touchOpacity.value > 0 && activeIndex.value >= 0 ? activeIndex.value + 1 : 0
  );
  const label = useDerivedValue(() => texts.labels[slot.value] ?? "");
  const labelX = useDerivedValue(
    () => cx - (texts.labelWidths[slot.value] ?? 0) / 2
  );
  const delta = useDerivedValue(() => texts.deltas[slot.value] ?? "");
  const deltaColor = useDerivedValue(
    () => texts.deltaColors[slot.value] ?? theme.label
  );
  const deltaLabel = useDerivedValue(() => texts.deltaLabels[slot.value] ?? "");
  // The delta and its suffix centre together as one line.
  const deltaX = useDerivedValue(() => {
    const dw = texts.deltaWidths[slot.value] ?? 0;
    const lw = texts.deltaLabelWidths[slot.value] ?? 0;
    return cx - (dw + (lw > 0 ? DELTA_SPACE + lw : 0)) / 2;
  });
  const deltaLabelX = useDerivedValue(() => {
    const dw = texts.deltaWidths[slot.value] ?? 0;
    const lw = texts.deltaLabelWidths[slot.value] ?? 0;
    return cx - (dw + (lw > 0 ? DELTA_SPACE + lw : 0)) / 2 + dw + DELTA_SPACE;
  });

  // Stack the lines around the centre; keep the delta row reserved so the
  // stack doesn't jump between bins.
  const valueSize = fonts.centerValue.getSize();
  const stackBelow = LABEL_GAP + (texts.hasDelta ? DELTA_GAP : 0);
  const centeredBaseline = cy + valueSize * 0.35 - stackBelow / 2;
  // Partial arcs (e.g. a semicircle) crop below the centre: lift the text.
  const plotBottom = height - legendHeight;
  const lift = Math.max(0, centeredBaseline + stackBelow - (plotBottom - 6));
  const valueY = centeredBaseline - lift;
  const resolvedLabelColor = labelColor ?? theme.label;

  return (
    <Group>
      <CenterValue
        color={valueColor ?? theme.foreground}
        cx={cx}
        font={fonts.centerValue}
        numbers={texts.numbers}
        slot={slot}
        values={texts.values}
        y={valueY}
      />
      <Text
        color={resolvedLabelColor}
        font={fonts.centerLabel}
        text={label}
        x={labelX}
        y={valueY + LABEL_GAP}
      />
      {texts.hasDelta ? (
        <>
          <Text
            color={deltaColor}
            font={fonts.centerDelta}
            text={delta}
            x={deltaX}
            y={valueY + LABEL_GAP + DELTA_GAP}
          />
          <Text
            color={resolvedLabelColor}
            font={fonts.centerLabel}
            text={deltaLabel}
            x={deltaLabelX}
            y={valueY + LABEL_GAP + DELTA_GAP}
          />
        </>
      ) : null}
    </Group>
  );
}

/**
 * The big number, centred on `cx`. Rolls between slots like web NumberFlow,
 * on the UI thread (scrubbing never re-renders React).
 */
function CenterValue({
  values,
  numbers,
  slot,
  cx,
  y,
  font,
  color,
}: {
  values: string[];
  numbers: number[];
  slot: SharedValue<number>;
  cx: number;
  y: number;
  font: SkFont;
  color: string;
}) {
  const text = useDerivedValue(() => values[slot.value] ?? "");
  const value = useDerivedValue(() => numbers[slot.value] ?? 0);
  return (
    <NumberFlow
      align="center"
      color={color}
      font={font}
      maxIntegerDigits={9}
      text={text}
      value={value}
      x={cx}
      y={y}
    />
  );
}

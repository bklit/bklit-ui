import { Circle, Group, type SkFont, Text } from "@shopify/react-native-skia";
import {
  type SharedValue,
  useAnimatedReaction,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import {
  RADIAL_DIM_MS,
  type RadialFonts,
  type ResolvedRadialSeries,
  useRadialChart,
} from "./radial-context";

export interface RadialLegendProps {
  /** Format the per-series totals. Default: en-US integer. */
  formatValue?: (value: number) => string;
  /** Show each series' total after its label. Default: true. */
  showValues?: boolean;
  /** Label colour. Default: theme label. */
  labelColor?: string;
  /** Value colour (non-emphasized series). Default: theme foreground. */
  valueColor?: string;
  /** Opacity of the other items while one is pressed. Default: 0.35. */
  fadedOpacity?: number;
}

/** Gap between the plot and the legend strip. */
export const RADIAL_LEGEND_GAP = 6;
const ROW_H = 22;
const DOT = 8;
const DOT_GAP = 8;
const VALUE_GAP = 6;
const ITEM_GAP = 18;
const SIDE = 12;

const defaultFormat = (value: number) =>
  Math.round(value).toLocaleString("en-US");

export interface RadialLegendItemLayout {
  /** Item origin in legend px. */
  x: number;
  y: number;
  width: number;
  label: string;
  value: string;
  labelWidth: number;
}

/**
 * Wrapped, centred rows of "● Label value" items. Shared by the chart (to
 * reserve height and hit-test presses) and the legend (to draw).
 */
export function layoutRadialLegend({
  series,
  totals,
  fonts,
  width,
  formatValue = defaultFormat,
  showValues = true,
}: {
  series: ResolvedRadialSeries[];
  totals: Record<string, number>;
  fonts: RadialFonts;
  width: number;
  formatValue?: (value: number) => string;
  showValues?: boolean;
}): { items: RadialLegendItemLayout[]; height: number; rowHeight: number } {
  const maxRow = Math.max(0, width - SIDE * 2);
  const measured = series.map((s) => {
    const label = s.label;
    const value = showValues ? formatValue(totals[s.dataKey] ?? 0) : "";
    const labelWidth = fonts.legend.getTextWidth(label);
    const valueWidth = value ? fonts.legendStrong.getTextWidth(value) : 0;
    const w = DOT + DOT_GAP + labelWidth + (value ? VALUE_GAP + valueWidth : 0);
    return { label, value, labelWidth, width: w };
  });

  // Greedy wrap, then centre each row.
  const rows: (typeof measured)[] = [];
  let row: typeof measured = [];
  let rowWidth = 0;
  for (const m of measured) {
    const next = row.length ? rowWidth + ITEM_GAP + m.width : m.width;
    if (row.length && next > maxRow) {
      rows.push(row);
      row = [m];
      rowWidth = m.width;
    } else {
      row.push(m);
      rowWidth = next;
    }
  }
  if (row.length) {
    rows.push(row);
  }

  const items: RadialLegendItemLayout[] = [];
  rows.forEach((r, ri) => {
    const total =
      r.reduce((sum, m) => sum + m.width, 0) + ITEM_GAP * (r.length - 1);
    let x = (width - total) / 2;
    for (const m of r) {
      items.push({ ...m, x, y: ri * ROW_H });
      x += m.width + ITEM_GAP;
    }
  });
  return { items, height: rows.length * ROW_H, rowHeight: ROW_H };
}

/**
 * Inline legend under a {@link RadialChart}: dot, muted label and the series
 * total (tinted for `emphasize` series). Press and hold an item to isolate
 * its series; dot bars dim the others.
 */
export function RadialLegend({
  formatValue,
  showValues,
  labelColor,
  valueColor,
  fadedOpacity = 0.35,
}: RadialLegendProps) {
  const { series, totals, fonts, width, theme, legendTop, activeSeries } =
    useRadialChart();
  const { items, rowHeight } = layoutRadialLegend({
    series,
    totals,
    fonts,
    width,
    formatValue,
    showValues,
  });
  const baseline = rowHeight / 2 + fonts.legend.getSize() * 0.35;

  return (
    <Group>
      {items.map((item, i) => {
        const s = series[i];
        if (!s) {
          return null;
        }
        return (
          <LegendItem
            activeSeries={activeSeries}
            baseline={legendTop + item.y + baseline}
            color={s.color}
            dotY={legendTop + item.y + rowHeight / 2}
            fadedOpacity={fadedOpacity}
            fonts={fonts}
            index={i}
            item={item}
            key={s.dataKey}
            labelColor={labelColor ?? theme.label}
            valueColor={
              s.emphasize ? s.color : (valueColor ?? theme.foreground)
            }
          />
        );
      })}
    </Group>
  );
}

function LegendItem({
  item,
  index,
  color,
  labelColor,
  valueColor,
  fonts,
  dotY,
  baseline,
  activeSeries,
  fadedOpacity,
}: {
  item: RadialLegendItemLayout;
  index: number;
  color: string;
  labelColor: string;
  valueColor: string;
  fonts: RadialFonts;
  dotY: number;
  baseline: number;
  activeSeries: SharedValue<number>;
  fadedOpacity: number;
}) {
  const opacity = useSharedValue(1);
  useAnimatedReaction(
    () =>
      activeSeries.value >= 0 && activeSeries.value !== index
        ? fadedOpacity
        : 1,
    (next, prev) => {
      if (next !== prev) {
        opacity.value = withTiming(next, { duration: RADIAL_DIM_MS });
      }
    }
  );
  const labelX = item.x + DOT + DOT_GAP;
  return (
    <Group opacity={opacity}>
      <Circle color={color} cx={item.x + DOT / 2} cy={dotY} r={DOT / 2} />
      <Text
        color={labelColor}
        font={fonts.legend}
        text={item.label}
        x={labelX}
        y={baseline}
      />
      {item.value ? (
        <LegendValue
          color={valueColor}
          font={fonts.legendStrong}
          text={item.value}
          x={labelX + item.labelWidth + VALUE_GAP}
          y={baseline}
        />
      ) : null}
    </Group>
  );
}

/** The value text; kept separate so it can become a rolling number. */
function LegendValue({
  text,
  x,
  y,
  color,
  font,
}: {
  text: string;
  x: number;
  y: number;
  color: string;
  font: SkFont;
}) {
  return <Text color={color} font={font} text={text} x={x} y={y} />;
}

RadialLegend.isRadialLegend = true;

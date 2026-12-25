import {
  type ChartDescription,
  type ChartText,
  describeRows,
  listOf,
  percent,
  plural,
} from "./chart-description";

interface RingValue {
  label: string;
  value: number;
  maxValue: number;
}

export function describeRings(
  data: readonly RingValue[],
  { formatValue, maxRows, rowLabel = "Ring", valueLabel = "Value" }: ChartText
): ChartDescription {
  const progress = (ring: RingValue) => percent(ring.value, ring.maxValue);
  return describeRows({
    title: "Ring chart",
    rowLabel,
    columns: [
      { key: "value", label: valueLabel },
      { key: "goal", label: "Out of" },
      { key: "progress", label: "Progress" },
    ],
    rows: data.map((ring) => ({
      header: ring.label,
      cells: [
        formatValue(ring.value),
        formatValue(ring.maxValue),
        progress(ring),
      ],
    })),
    summary:
      data.length === 0
        ? "Ring chart with no data."
        : `Ring chart with ${plural(data.length, "ring")}. ${listOf(data.map((ring) => `${ring.label} ${progress(ring)}`))}.`,
    noun: "rings",
    maxRows,
  });
}

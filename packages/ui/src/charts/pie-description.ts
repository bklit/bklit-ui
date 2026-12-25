import {
  type ChartDescription,
  type ChartText,
  describeRows,
  most,
  percent,
  plural,
} from "./chart-description";

interface Slice {
  label: string;
  value: number;
}

export function describePie(
  data: readonly Slice[],
  { formatValue, maxRows, rowLabel = "Slice", valueLabel = "Value" }: ChartText
): ChartDescription {
  const total = data.reduce((sum, slice) => sum + slice.value, 0);
  const text = (slice: Slice | undefined) =>
    slice
      ? `${slice.label} ${formatValue(slice.value)} (${percent(slice.value, total)})`
      : "";
  return describeRows({
    title: "Pie chart",
    rowLabel,
    columns: [
      { key: "value", label: valueLabel },
      { key: "share", label: "Share" },
    ],
    rows: data.map((slice) => ({
      header: slice.label,
      cells: [formatValue(slice.value), percent(slice.value, total)],
    })),
    summary:
      data.length === 0
        ? "Pie chart with no data."
        : `Pie chart with ${plural(data.length, "slice")}, ${formatValue(total)} in total. Largest, ${text(most(data, (slice) => slice.value))}. Smallest, ${text(most(data, (slice) => -slice.value))}.`,
    noun: "slices",
    maxRows,
    sizes: data.map((slice) => slice.value),
  });
}

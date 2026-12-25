import {
  type ChartDescription,
  type ChartTableColumn,
  type ChartText,
  describeRows,
  listOf,
  most,
  NO_DATA,
  plural,
} from "./chart-description";

interface RadarSeries {
  label: string;
  values: Record<string, number>;
}

export function describeRadar(
  data: readonly RadarSeries[],
  metrics: readonly ChartTableColumn[],
  { formatValue, maxRows, rowLabel = "Series" }: ChartText
): ChartDescription {
  const cell = (values: Record<string, number>, key: string) => {
    const value = values[key];
    return value === undefined ? NO_DATA : formatValue(value);
  };
  const details = data.map(({ label, values }) => {
    const known = metrics.filter(({ key }) => values[key] !== undefined);
    const high = most(known, ({ key }) => values[key] ?? 0);
    const low = most(known, ({ key }) => -(values[key] ?? 0));
    return high && low
      ? `${label}: highest ${high.label} ${cell(values, high.key)}, lowest ${low.label} ${cell(values, low.key)}.`
      : `${label}: no data.`;
  });
  return describeRows({
    title: "Radar chart",
    rowLabel,
    columns: metrics.map(({ key, label }) => ({ key, label })),
    rows: data.map(({ label, values }) => ({
      header: label,
      cells: metrics.map(({ key }) => cell(values, key)),
    })),
    summary:
      data.length === 0
        ? "Radar chart with no data."
        : [
            `Radar chart of ${listOf(data.map(({ label }) => label))} across ${plural(metrics.length, "measure")}.`,
            ...details,
          ].join(" "),
    noun: "series",
    maxRows,
  });
}

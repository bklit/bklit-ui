import {
  type ChartDescription,
  type ChartText,
  describeRows,
  percent,
} from "./chart-description";

interface Zone {
  from: number;
  to: number;
  label?: string;
}

export function describeGauge(
  {
    formatted,
    value,
    zones = [],
  }: { formatted: string; value: number; zones?: readonly Zone[] },
  { valueLabel = "Value" }: ChartText
): ChartDescription {
  // Without a name a zone is only a colour, so its range stands in.
  const zone = zones.find(({ from, to }) => value >= from && value <= to);
  const zoneName = zone && (zone.label ?? `${zone.from} to ${zone.to}`);
  const filled = percent(value, 100);
  const isPercent = formatted === filled;
  return describeRows({
    title: "Gauge",
    rowLabel: "Measure",
    columns: [
      { key: "value", label: "Value" },
      ...(isPercent ? [] : [{ key: "filled", label: "Filled" }]),
      ...(zoneName ? [{ key: "zone", label: "Zone" }] : []),
    ],
    rows: [
      {
        header: valueLabel,
        cells: [
          formatted,
          ...(isPercent ? [] : [filled]),
          ...(zoneName ? [zoneName] : []),
        ],
      },
    ],
    summary: `Gauge showing ${valueLabel.toLowerCase()} ${formatted}${isPercent ? "" : `, ${filled} full`}${zoneName ? `, in the ${zoneName.toLowerCase()} zone` : ""}.`,
    noun: "values",
    maxRows: 1,
  });
}

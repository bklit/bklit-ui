import {
  type ChartDescription,
  type ChartText,
  describeRows,
  most,
  percent,
  percentFmt,
  plural,
} from "./chart-description";

interface Stage {
  label: string;
  value: number;
}

export function describeFunnel(
  data: readonly Stage[],
  { formatValue, maxRows, rowLabel = "Stage", valueLabel = "Value" }: ChartText
): ChartDescription {
  const first = data[0];
  const last = data.at(-1);
  const drops = data.slice(1).map((to, index) => {
    const from = data[index] as Stage;
    return { from, to, lost: from.value === 0 ? 0 : 1 - to.value / from.value };
  });
  const worst = most(drops, ({ lost }) => lost);
  const sentences =
    first && last
      ? [
          `Funnel with ${plural(data.length, "stage")}, from ${first.label} ${formatValue(first.value)} to ${last.label} ${formatValue(last.value)} (${percent(last.value, first.value)}).`,
        ]
      : ["Funnel with no data."];
  if (worst && worst.lost > 0) {
    sentences.push(
      `Biggest drop, ${worst.from.label} to ${worst.to.label}: ${percentFmt.format(worst.lost)} lost.`
    );
  }
  return describeRows({
    title: "Funnel chart",
    rowLabel,
    columns: [
      { key: "value", label: valueLabel },
      { key: "first", label: "Of first stage" },
      { key: "previous", label: "Of previous stage" },
    ],
    rows: data.map((stage, index) => ({
      header: stage.label,
      cells: [
        formatValue(stage.value),
        percent(stage.value, first?.value ?? 0),
        percent(stage.value, data[index - 1]?.value ?? stage.value),
      ],
    })),
    summary: sentences.join(" "),
    noun: "stages",
    maxRows,
  });
}

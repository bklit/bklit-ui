import {
  type ChartDescription,
  type ChartText,
  countFmt,
  plural,
} from "../chart-description";

interface Flow {
  nodes: readonly { name: string }[];
  links: readonly { source: number; target: number; value: number }[];
}

export function describeFlow(
  { links, nodes }: Flow,
  { formatValue, maxRows, valueLabel = "Value" }: ChartText
): ChartDescription {
  const nodeName = (index: number) => nodes[index]?.name ?? `Node ${index + 1}`;
  const value = (index: number) => formatValue(links[index]?.value ?? 0);
  const largestFirst = links
    .map((_, index) => index)
    .sort((a, b) => (links[b]?.value ?? 0) - (links[a]?.value ?? 0));
  const indices = largestFirst.slice(0, maxRows).sort((a, b) => a - b);
  const largest = largestFirst[0];
  const describePoint = (index: number) => {
    const link = links[index];
    return link
      ? `${nodeName(link.source)} to ${nodeName(link.target)}: ${value(index)} ${valueLabel.toLowerCase()}`
      : "";
  };

  const summary =
    largest === undefined
      ? "Sankey diagram with no data."
      : `Sankey diagram with ${plural(nodes.length, "node")} and ${plural(links.length, "link")}. Largest link, ${describePoint(largest)}.`;

  return {
    title: "Sankey diagram",
    rowLabel: "From",
    columns: [
      { key: "target", label: "To" },
      { key: "value", label: valueLabel },
    ],
    rows: indices.map((index) => ({
      index,
      header: nodeName(links[index]?.source ?? -1),
      cells: [nodeName(links[index]?.target ?? -1), value(index)],
    })),
    note:
      indices.length < links.length
        ? `Showing the largest ${countFmt.format(indices.length)} of ${countFmt.format(links.length)} links.`
        : null,
    summary,
    pointCount: links.length,
    describePoint,
  };
}

import {
  type ChartDescription,
  type ChartText,
  describeRows,
  most,
  percent,
  plural,
} from "./chart-description";

interface Branch {
  name: string;
  value?: number;
  children?: Branch[];
}

interface FlatBranch {
  name: string;
  parent: string;
  parentValue: number;
  depth: number;
  value: number;
}

const branchTotal = (node: Branch): number =>
  node.children?.length
    ? node.children.reduce((sum, child) => sum + branchTotal(child), 0)
    : (node.value ?? 0);

/** Every node below the root, each parent before its children. */
function flatten(node: Branch, depth = 1): FlatBranch[] {
  const parentValue = branchTotal(node);
  return (node.children ?? []).flatMap((child) => [
    {
      name: child.name,
      parent: node.name,
      parentValue,
      depth,
      value: branchTotal(child),
    },
    ...flatten(child, depth + 1),
  ]);
}

/** Rows run depth first, the order sunburst arcs are numbered in. */
export function describeHierarchy(
  kind: string,
  data: Branch,
  { formatValue, maxRows, rowLabel = "Name", valueLabel = "Value" }: ChartText
): ChartDescription {
  const nodes = flatten(data);
  const groups = nodes.filter(({ depth }) => depth === 1);
  const largest = most(groups, ({ value }) => value);
  return describeRows({
    title: `${kind} of ${data.name}`,
    rowLabel,
    columns: [
      { key: "parent", label: "Part of" },
      { key: "value", label: valueLabel },
      { key: "share", label: "Share of parent" },
    ],
    rows: nodes.map((node) => ({
      header: node.name,
      cells: [
        node.parent,
        formatValue(node.value),
        percent(node.value, node.parentValue),
      ],
    })),
    summary: largest
      ? `${kind} of ${data.name}, ${formatValue(branchTotal(data))} in total, ${plural(groups.length, "top-level group")}. Largest, ${largest.name} ${formatValue(largest.value)} (${percent(largest.value, largest.parentValue)}).`
      : `${kind} with no data.`,
    noun: "nodes",
    maxRows,
    sizes: nodes.map(({ value }) => value),
  });
}

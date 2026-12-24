import type { TreemapNode } from "@bklitui/ui/charts";

/** The tree as source code, one leaf per line. */
export function treemapNodeSource(node: TreemapNode, indent = ""): string {
  const fields = [`name: ${JSON.stringify(node.name)}`];
  if (node.color) {
    fields.push(`color: ${JSON.stringify(node.color)}`);
  }
  if (!node.children) {
    fields.push(`value: ${node.value}`);
    return `{ ${fields.join(", ")} }`;
  }
  const inner = `${indent}  `;
  const children = node.children
    .map((child) => `${inner}  ${treemapNodeSource(child, `${inner}  `)},`)
    .join("\n");
  return `{\n${inner}${fields.join(`,\n${inner}`)},\n${inner}children: [\n${children}\n${inner}],\n${indent}}`;
}

export function treemapDataSource(data: TreemapNode, type = false): string {
  return `const data${type ? ": TreemapNode" : ""} = ${treemapNodeSource(data)};`;
}

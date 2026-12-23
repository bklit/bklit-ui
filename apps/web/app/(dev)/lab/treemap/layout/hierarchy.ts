import { at } from "./geometry";

/** Same shape as the sunburst's `SunburstNode`. */
export interface TreemapDatum {
  name: string;
  value?: number;
  color?: string;
  /** Optional fill override for patterns/gradients (e.g. "url(#patternId)"). */
  fill?: string;
  children?: TreemapDatum[];
}

export interface TreemapNode {
  /** Path of names from the root: stable across value changes. */
  id: string;
  index: number;
  name: string;
  value: number;
  depth: number;
  /** Levels below this node; 0 for leaves. */
  height: number;
  parent: number;
  children: number[];
  color?: string;
  fill?: string;
}

export interface Hierarchy {
  nodes: TreemapNode[];
  byId: Map<string, TreemapNode>;
}

const SEPARATOR = " / ";

export function sumValues(datum: TreemapDatum): number {
  if (datum.children?.length) {
    return datum.children.reduce((sum, child) => sum + sumValues(child), 0);
  }
  return Math.max(0, datum.value ?? 0);
}

/** Largest first at every level. Layout order follows the data's own order. */
export function sortDescending(datum: TreemapDatum): TreemapDatum {
  if (!datum.children) {
    return datum;
  }
  return {
    ...datum,
    children: datum.children
      .map(sortDescending)
      .sort((a, b) => sumValues(b) - sumValues(a)),
  };
}

/** Flattens the data; nodes without a positive value are left out. */
export function buildHierarchy(root: TreemapDatum): Hierarchy {
  const nodes: TreemapNode[] = [];
  const visit = (datum: TreemapDatum, parent: TreemapNode | null) => {
    const node: TreemapNode = {
      id: parent ? `${parent.id}${SEPARATOR}${datum.name}` : datum.name,
      index: nodes.length,
      name: datum.name,
      value: sumValues(datum),
      depth: parent ? parent.depth + 1 : 0,
      height: 0,
      parent: parent ? parent.index : -1,
      children: [],
      color: datum.color,
      fill: datum.fill,
    };
    nodes.push(node);
    for (const child of datum.children ?? []) {
      if (sumValues(child) > 0) {
        const built = visit(child, node);
        node.children.push(built.index);
        node.height = Math.max(node.height, built.height + 1);
      }
    }
    return node;
  };
  visit(root, null);
  return { nodes, byId: new Map(nodes.map((node) => [node.id, node])) };
}

/** Node indexes from the root down to `node`, both included. */
export function pathTo(hierarchy: Hierarchy, node: TreemapNode): number[] {
  const path: number[] = [];
  let current: TreemapNode | undefined = node;
  while (current) {
    path.unshift(current.index);
    current = hierarchy.nodes[current.parent];
  }
  return path;
}

export function isWithin(
  hierarchy: Hierarchy,
  index: number,
  ancestor: number
): boolean {
  let current = index;
  while (current > ancestor) {
    current = at(hierarchy.nodes, current).parent;
  }
  return current === ancestor;
}

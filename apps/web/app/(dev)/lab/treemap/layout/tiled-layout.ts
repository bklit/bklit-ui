/**
 * Space-filling layouts: squared and convex. Both split a parent's area
 * between its children, level by level, with the same gaps and padding.
 */
import {
  at,
  deepestPoint,
  insetPolygon,
  type Polygon,
  polygonArea,
  polygonBounds,
  rectPolygon,
} from "./geometry";
import type { Hierarchy, TreemapNode } from "./hierarchy";
import { type ConvexState, subdivideConvex } from "./power-diagram";
import { squarify } from "./squarify";

export interface TiledOptions {
  kind: "squared" | "convex";
  /** Space between sibling groups. */
  groupGap: number;
  /** Space between a group's edge and its children. */
  groupPadding: number;
  /** Lloyd steps of the convex layout. */
  relaxation: number;
  /** Levels to show below the focus; deeper nodes are merged. 0 shows all. */
  levels: number;
  /** Height of the name strip a group gets (squared only), 0 for none. */
  headerHeight?: (node: TreemapNode, width: number, height: number) => number;
}

export interface TiledLayout {
  /** Outline of every visible node, before the gap between cells. */
  cells: Map<number, Polygon>;
  /** Visible nodes that are drawn as cells, not as groups. */
  leaves: number[];
  headers: Map<number, number>;
}

const ROUNDS = 16;
const TOLERANCE = 5e-4;

interface Context {
  hierarchy: Hierarchy;
  options: TiledOptions;
  layout: TiledLayout;
  states: Map<number, ConvexState>;
  floor: number;
}

/** Insets by `distance`, or by less when that would eat most of the cell. */
function insetGently(polygon: Polygon, distance: number): Polygon {
  if (distance <= 0) {
    return polygon;
  }
  const depth = deepestPoint(polygon)?.distance ?? 0;
  return insetPolygon(polygon, Math.min(distance, depth * 0.35));
}

function contentArea(context: Context, node: TreemapNode, cell: Polygon) {
  const { groupPadding, kind, headerHeight } = context.options;
  let strip = 0;
  let content = cell;
  if (kind === "squared" && headerHeight) {
    const bounds = polygonBounds(cell);
    strip = headerHeight(node, bounds.width, bounds.height);
    if (strip > 0) {
      content = rectPolygon({
        x: bounds.x,
        y: bounds.y + strip,
        width: bounds.width,
        height: bounds.height - strip,
      });
    }
  }
  context.layout.headers.set(node.index, strip);
  if (groupPadding <= 0) {
    return content;
  }
  // Under a header the strip already separates the top edge.
  const inner = insetGently(content, groupPadding);
  if (strip === 0) {
    return inner;
  }
  const bounds = polygonBounds(inner);
  const top = polygonBounds(content).y;
  return rectPolygon({
    ...bounds,
    y: top,
    height: bounds.y + bounds.height - top,
  });
}

function split(
  context: Context,
  node: TreemapNode,
  shares: number[],
  content: Polygon
): Polygon[] {
  if (context.options.kind === "squared") {
    return squarify(shares, polygonBounds(content)).map(rectPolygon);
  }
  const previous = context.states.get(node.index);
  const { cells, state } = subdivideConvex(
    shares,
    content,
    previous ? 2 : context.options.relaxation,
    previous
  );
  context.states.set(node.index, state);
  return cells;
}

/** Lays out everything below `node`; returns the area its leaves end up with. */
function place(context: Context, node: TreemapNode, cell: Polygon): number {
  const { hierarchy, layout, options, floor } = context;
  layout.cells.set(node.index, cell);
  if (node.height === 0 || node.depth >= floor) {
    return polygonArea(cell);
  }
  const children = node.children.map((index) => at(hierarchy.nodes, index));
  const content = contentArea(context, node, cell);
  const hasGroups = children.some(
    (child) => child.height > 0 && child.depth < floor
  );
  const separation = hasGroups ? options.groupGap / 2 : 0;
  // Gaps, padding and headers cost small groups relatively more. Handing the
  // loss back through the shares keeps leaf areas comparable across groups.
  let shares = children.map((child) => child.value);
  let total = 0;
  for (let round = 0; round < (hasGroups ? ROUNDS : 1); round++) {
    const areas = split(context, node, shares, content).map((polygon, i) =>
      place(context, at(children, i), insetGently(polygon, separation))
    );
    total = areas.reduce((sum, area) => sum + area, 0);
    const wanted = children.map((child) => (child.value / node.value) * total);
    const error = Math.max(
      ...wanted.map((area, i) => Math.abs(at(areas, i) / area - 1))
    );
    if (error < TOLERANCE || round === ROUNDS - 1) {
      break;
    }
    shares = shares.map((share, i) => {
      const factor = at(wanted, i) / Math.max(at(areas, i), 1e-6);
      return share * Math.min(2, Math.max(0.5, factor));
    });
  }
  return total;
}

export function layoutTiled(
  hierarchy: Hierarchy,
  focus: TreemapNode,
  boundary: Polygon,
  options: TiledOptions
): TiledLayout {
  const layout: TiledLayout = {
    cells: new Map(),
    leaves: [],
    headers: new Map(),
  };
  const floor =
    options.levels > 0 ? focus.depth + options.levels : Number.MAX_SAFE_INTEGER;
  const context: Context = {
    hierarchy,
    // The focused node fills the frame, so it never gets a strip of its own.
    options: {
      ...options,
      headerHeight: options.headerHeight
        ? (node, width, height) =>
            node === focus
              ? 0
              : (options.headerHeight?.(node, width, height) ?? 0)
        : undefined,
    },
    layout,
    states: new Map(),
    floor,
  };
  place(context, focus, boundary);
  for (const index of layout.cells.keys()) {
    const node = at(hierarchy.nodes, index);
    if (node.height === 0 || node.depth >= floor) {
      layout.leaves.push(index);
    }
  }
  return layout;
}

export interface AreaError {
  max: number;
  mean: number;
}

/** How far cell areas are from being proportional to value (0.01 = 1%). */
export function areaError(
  hierarchy: Hierarchy,
  leaves: readonly number[],
  areaOf: (index: number) => number
): AreaError {
  const areas = leaves.map(areaOf);
  const total = areas.reduce((sum, area) => sum + area, 0);
  const values = leaves.map((index) => at(hierarchy.nodes, index).value);
  const valueTotal = values.reduce((sum, value) => sum + value, 0);
  const errors = areas.map((area, i) =>
    Math.abs(area / total / (at(values, i) / valueTotal) - 1)
  );
  return {
    max: Math.max(0, ...errors),
    mean: errors.reduce((sum, error) => sum + error, 0) / (errors.length || 1),
  };
}

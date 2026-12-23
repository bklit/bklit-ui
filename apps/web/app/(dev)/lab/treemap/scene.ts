/** Turns data, settings and a size into the exact picture to draw. */
import type { LabConfig } from "./lab-config";
import { boundaryPolygon } from "./layout/boundary";
import { layoutBubbles } from "./layout/bubble-layout";
import {
  at,
  type Bounds,
  clamp,
  type Point,
  type Polygon,
  polygonArea,
  polygonBounds,
  resampleOutline,
  roundedCell,
  type Shape,
  shapePath,
  shapeToPolygon,
} from "./layout/geometry";
import type { Hierarchy, TreemapNode } from "./layout/hierarchy";
import {
  type CellLabel,
  fitLabel,
  LINE_HEIGHT,
  type MeasureText,
} from "./layout/label-fit";
import {
  type AreaError,
  areaError,
  layoutTiled,
  type TiledLayout,
} from "./layout/tiled-layout";

export interface CellTarget {
  shape: Shape;
  label: CellLabel | null;
  /** Largest circle that fits, in px. */
  inradius: number;
  /** Distance between contour lines, and how many; 0 when not topographic. */
  ringGap: number;
  ringCount: number;
}

export interface GroupTarget {
  path: string;
  outline: Point[];
  /** Name in the strip above a squared group. */
  header: CellLabel | null;
}

export interface Scene {
  cells: Map<number, CellTarget>;
  groups: Map<number, GroupTarget>;
  /** Where each visible node sits: what a zoom starts from. */
  bounds: Map<number, Bounds>;
  frame: Bounds;
  focus: number;
  error: AreaError;
  milliseconds: number;
}

export const OUTLINE_POINTS = 240;
const HEADER_HEIGHT = 24;
const HEADER_SIZE = 12;
const MIN_LABEL = 11;
const MIN_RING_GAP = 6;
const MAX_LABEL = 17;

export type SceneConfig = Pick<
  LabConfig,
  | "layout"
  | "contour"
  | "levels"
  | "gap"
  | "groupGap"
  | "padding"
  | "radius"
  | "header"
  | "boundary"
  | "boundaryRadius"
  | "relax"
  | "bubblePadding"
  | "smooth"
  | "rings"
  | "ringBy"
  | "labels"
>;

export interface SceneInput {
  hierarchy: Hierarchy;
  focus: TreemapNode;
  config: SceneConfig;
  frame: Bounds;
  format: (value: number) => string;
  measure: MeasureText;
}

/** Type grows with the cell, but only from small to slightly less small. */
const labelSize = (area: number) =>
  Math.round(clamp(9.5 + Math.sqrt(area) * 0.028, MIN_LABEL, MAX_LABEL) * 2) /
  2;

function labelFor(
  input: SceneInput,
  node: TreemapNode,
  polygon: Polygon,
  placement: "corner" | "centre" | "summit"
): CellLabel | null {
  if (!input.config.labels) {
    return null;
  }
  return fitLabel(polygon, {
    name: node.name,
    value: input.format(node.value),
    size: labelSize(polygonArea(polygon)),
    minSize: MIN_LABEL,
    padding: placement === "corner" ? 9 : 7,
    placement,
    measure: input.measure,
  });
}

function headerLabel(
  input: SceneInput,
  node: TreemapNode,
  bounds: Bounds
): CellLabel {
  const name = {
    text: node.name,
    strong: true,
    width: input.measure(node.name, HEADER_SIZE, true),
  };
  const height = HEADER_SIZE * LINE_HEIGHT;
  return {
    key: "header",
    lines: [name],
    size: HEADER_SIZE,
    width: name.width,
    height,
    x: bounds.x + 2 + name.width / 2,
    y: bounds.y + (HEADER_HEIGHT - 2) / 2,
    align: 0,
  };
}

function ringsFor(
  { config }: SceneInput,
  inradius: number,
  share: number
): Pick<CellTarget, "ringGap" | "ringCount"> {
  if (config.ringBy === "size") {
    const ringGap = 44 / (config.rings + 1);
    return { ringGap, ringCount: Math.floor((inradius * 0.94) / ringGap) };
  }
  const ringCount = Math.min(
    Math.max(1, Math.round(config.rings * Math.sqrt(share))),
    Math.floor(inradius / MIN_RING_GAP)
  );
  return { ringGap: inradius / (ringCount + 0.8), ringCount };
}

function layoutFor(input: SceneInput): TiledLayout {
  const { config, frame, hierarchy, focus, measure } = input;
  const squared = config.layout === "squared";
  const hasGroups = focus.children.some(
    (index) => at(hierarchy.nodes, index).height > 0 && config.levels !== 1
  );
  // Gaps are taken off every cell; growing the frame by the same amount keeps
  // the outer cells flush with it.
  const bleed = config.gap / 2 + (hasGroups ? config.groupGap / 2 : 0);
  const outer = {
    x: frame.x - bleed,
    y: frame.y - bleed,
    width: frame.width + bleed * 2,
    height: frame.height + bleed * 2,
  };
  return layoutTiled(
    hierarchy,
    focus,
    boundaryPolygon(
      squared ? "rectangle" : config.boundary,
      outer,
      squared ? 0 : config.boundaryRadius
    ),
    {
      kind: squared ? "squared" : "convex",
      groupGap: config.groupGap,
      groupPadding: config.padding,
      relaxation: config.relax,
      levels: config.levels,
      headerHeight:
        squared && config.header && config.labels
          ? (node, width, height) =>
              height > HEADER_HEIGHT * 2.4 &&
              width > measure(node.name, HEADER_SIZE, true) + 8
                ? HEADER_HEIGHT
                : 0
          : undefined,
    }
  );
}

function buildTiled(input: SceneInput) {
  const { config, hierarchy, focus } = input;
  const layout = layoutFor(input);
  const topographic = config.layout === "contour";
  const cells: Scene["cells"] = new Map();
  const groups: Scene["groups"] = new Map();
  const bounds: Scene["bounds"] = new Map();
  const leaves = new Set(layout.leaves);
  const flowing = topographic ? "summit" : "centre";
  const placement = config.layout === "squared" ? "corner" : flowing;
  const largest = Math.max(
    ...layout.leaves.map((index) => at(hierarchy.nodes, index).value)
  );
  for (const [index, cell] of layout.cells) {
    const node = at(hierarchy.nodes, index);
    bounds.set(index, polygonBounds(cell));
    if (leaves.has(index)) {
      const { shape, inradius } = roundedCell(cell, config.gap, config.radius);
      cells.set(index, {
        shape,
        label: labelFor(input, node, shapeToPolygon(shape), placement),
        inradius,
        ...(topographic
          ? ringsFor(input, inradius, node.value / largest)
          : { ringGap: 0, ringCount: 0 }),
      });
    } else if (node !== focus) {
      const { shape } = roundedCell(cell, 0, config.radius + config.padding);
      groups.set(index, {
        path: shapePath(shape),
        outline: resampleOutline(shapeToPolygon(shape), OUTLINE_POINTS),
        header: layout.headers.get(index)
          ? headerLabel(input, node, polygonBounds(cell))
          : null,
      });
    }
  }
  const error = areaError(hierarchy, layout.leaves, (index) =>
    polygonArea(layout.cells.get(index) ?? [])
  );
  return { cells, groups, bounds, error };
}

function buildBubbles(input: SceneInput) {
  const { config, hierarchy, focus, frame } = input;
  const layout = layoutBubbles(hierarchy, focus, frame, {
    gap: config.gap,
    padding: config.bubblePadding,
    smooth: config.smooth,
    levels: config.levels,
  });
  const cells: Scene["cells"] = new Map();
  const groups: Scene["groups"] = new Map();
  const bounds: Scene["bounds"] = new Map([[focus.index, frame]]);
  for (const [index, { x, y, r }] of layout.circles) {
    const shape: Shape = { core: [{ x, y }], r };
    bounds.set(index, { x: x - r, y: y - r, width: r * 2, height: r * 2 });
    cells.set(index, {
      shape,
      label: labelFor(
        input,
        at(hierarchy.nodes, index),
        shapeToPolygon(shape),
        "centre"
      ),
      inradius: r,
      ringGap: 0,
      ringCount: 0,
    });
  }
  for (const [index, { path, outline }] of layout.contours) {
    bounds.set(index, polygonBounds(outline));
    groups.set(index, {
      path,
      outline: resampleOutline(outline, OUTLINE_POINTS),
      header: null,
    });
  }
  const error = areaError(hierarchy, layout.leaves, (index) => {
    const r = layout.circles.get(index)?.r ?? 0;
    return Math.PI * r * r;
  });
  return { cells, groups, bounds, error };
}

function buildScene(input: SceneInput): Scene {
  const started = performance.now();
  const { config, frame, focus } = input;
  const bubbles = config.layout === "contour" && config.contour === "bubbles";
  const parts = bubbles ? buildBubbles(input) : buildTiled(input);
  return {
    ...parts,
    frame,
    focus: focus.index,
    milliseconds: performance.now() - started,
  };
}

const CACHED_SCENES = 24;

/** Builds scenes for one data set, keeping recent ones for the way back. */
export function createSceneBuilder(
  source: Pick<SceneInput, "hierarchy" | "format" | "measure">
) {
  const scenes = new Map<string, Scene>();
  return (focus: TreemapNode, config: SceneConfig, frame: Bounds): Scene => {
    const key = JSON.stringify([focus.index, config, frame]);
    const known = scenes.get(key);
    if (known) {
      return known;
    }
    const scene = buildScene({ ...source, focus, config, frame });
    const [oldest] = scenes.keys();
    if (scenes.size >= CACHED_SCENES && oldest !== undefined) {
      scenes.delete(oldest);
    }
    scenes.set(key, scene);
    return scene;
  };
}

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  type BoundaryKind,
  boundaryPolygon,
} from "../treemap/treemap-boundary";
import { layoutBubbles } from "../treemap/treemap-bubble-layout";
import {
  clipHalfPlane,
  distanceInside,
  interpolatePair,
  isConvex,
  type Polygon,
  pairConvex,
  polygonArea,
  rectPolygon,
  roundedCell,
  shapeToPolygon,
} from "../treemap/treemap-geometry";
import {
  buildHierarchy,
  type Hierarchy,
  type TreemapItem,
  type TreemapNode,
} from "../treemap/treemap-hierarchy";
import { fitLabel, labelInside } from "../treemap/treemap-label-fit";
import { areaError, layoutTiled } from "../treemap/treemap-tiled-layout";

const group = (name: string, values: number[]): TreemapNode => ({
  name,
  children: values.map((value, i) => ({ name: `${name} ${i}`, value })),
});

/** 150 leaves in six groups, from very large to very small. */
const LARGE: TreemapNode = {
  name: "Large",
  children: Array.from({ length: 6 }, (_, g) =>
    group(
      `Group ${g}`,
      Array.from({ length: 25 }, (__, i) => 1200 / (i + 1) / (g + 1))
    )
  ),
};

const DATA: Record<string, TreemapNode> = {
  grouped: {
    name: "Budget",
    children: [
      group("Engineering", [14.2, 12.6, 9.8, 6.4, 4.1, 2.2]),
      group("Sales", [11.4, 7.2, 4.3, 2.9, 1.6]),
      group("People", [4.8, 2.9, 1.3, 0.9]),
    ],
  },
  flat: group("Flat", [10, 8, 5, 3, 1]),
  skewed: {
    name: "Skewed",
    children: [group("Big", [1840, 74]), group("Small", [3, 1])],
  },
  deep: {
    name: "Deep",
    children: [
      {
        name: "A",
        children: [group("A1", [84, 46, 22]), group("A2", [27, 14])],
      },
      group("B", [41, 34, 23]),
    ],
  },
  large: LARGE,
};

const FRAME = { x: 0, y: 0, width: 960, height: 600 };
const TILED = {
  groupGap: 10,
  groupPadding: 4,
  levels: 0,
  nameSize: (node: TreemapItem) => ({
    width: node.name.length * 7,
    height: 22,
  }),
} as const;

const hierarchies = Object.entries(DATA).map(
  ([id, data]) => [id, buildHierarchy(data)] as const
);
const grouped = () => buildHierarchy(DATA.grouped as TreemapNode);
const rootOf = (hierarchy: Hierarchy) => hierarchy.nodes[0] as TreemapItem;

/** Area two convex polygons share. */
function overlapArea(a: Polygon, b: Polygon): number {
  let shared = a;
  for (let i = 0; i < b.length && shared.length > 0; i++) {
    const p = b[i] as Polygon[number];
    const q = b[(i + 1) % b.length] as Polygon[number];
    const nx = q.y - p.y;
    const ny = p.x - q.x;
    shared = clipHalfPlane(shared, nx, ny, nx * p.x + ny * p.y);
  }
  return shared.length > 0 ? polygonArea(shared) : 0;
}

describe("tiled treemap layouts", () => {
  for (const kind of ["squared", "convex"] as const) {
    it(`${kind}: areas are proportional to value in every data set`, () => {
      for (const [id, hierarchy] of hierarchies) {
        const layout = layoutTiled(
          hierarchy,
          rootOf(hierarchy),
          rectPolygon(FRAME),
          { ...TILED, kind }
        );
        const error = areaError(hierarchy, layout.leaves, (index) =>
          polygonArea(layout.cells.get(index) ?? [])
        );
        assert.ok(error.max < 0.01, `${id}: ${error.max}`);
      }
    });
  }

  it("convex: cells are convex, inside the boundary and do not overlap", () => {
    const hierarchy = grouped();
    const kinds: BoundaryKind[] = ["rectangle", "ellipse", "circle", "hexagon"];
    for (const kind of kinds) {
      const boundary = boundaryPolygon(kind, FRAME, 40);
      const { cells, leaves } = layoutTiled(
        hierarchy,
        rootOf(hierarchy),
        boundary,
        { ...TILED, kind: "convex" }
      );
      const polygons = leaves.map((index) => cells.get(index) ?? []);
      for (const [i, polygon] of polygons.entries()) {
        assert.ok(isConvex(polygon, 1e-3), `${kind} cell ${i} is convex`);
        for (const point of polygon) {
          assert.ok(distanceInside(boundary, point) > -1e-3);
        }
        for (const other of polygons.slice(i + 1)) {
          assert.ok(overlapArea(polygon, other) < 0.01);
        }
      }
    }
  });

  it("gives the same layout for the same input", () => {
    const run = () => {
      const hierarchy = grouped();
      return [
        ...layoutTiled(hierarchy, rootOf(hierarchy), rectPolygon(FRAME), {
          ...TILED,
          kind: "convex",
        }).cells,
      ];
    };
    assert.deepEqual(run(), run());
  });
});

describe("bubble layout", () => {
  it("packs circles without overlap, inside the frame, area ∝ value", () => {
    for (const [id, hierarchy] of hierarchies) {
      const { circles, leaves, contours } = layoutBubbles(
        hierarchy,
        rootOf(hierarchy),
        FRAME,
        { gap: 3, padding: 8, smooth: 16, levels: 0 }
      );
      const placed = [...circles.values()];
      for (const [i, a] of placed.entries()) {
        for (const b of placed.slice(i + 1)) {
          const gap = Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r;
          assert.ok(gap > 0, `${id}: circles overlap by ${-gap}`);
        }
      }
      for (const { outline } of contours.values()) {
        for (const { x, y } of outline) {
          assert.ok(x > -0.5 && x < FRAME.width + 0.5, `${id}: x ${x}`);
          assert.ok(y > -0.5 && y < FRAME.height + 0.5, `${id}: y ${y}`);
        }
      }
      const error = areaError(
        hierarchy,
        leaves,
        (index) => (circles.get(index)?.r ?? 0) ** 2
      );
      assert.ok(error.max < 1e-6);
    }
  });
});

describe("convex morph", () => {
  const square = rectPolygon({ x: 0, y: 0, width: 200, height: 120 });
  const hexagon = boundaryPolygon(
    "hexagon",
    { x: 90, y: 40, width: 180, height: 150 },
    0
  );

  it("starts and ends exactly on its shapes and stays convex between", () => {
    const pair = pairConvex(square, hexagon);
    assert.ok(Math.abs(polygonArea(interpolatePair(pair, 0)) - 24_000) < 1e-6);
    assert.ok(
      Math.abs(polygonArea(interpolatePair(pair, 1)) - polygonArea(hexagon)) <
        1e-6
    );
    for (let t = 0; t <= 1; t += 0.1) {
      assert.ok(isConvex(interpolatePair(pair, t)));
    }
  });

  it("keeps a label inside when it fits both ends", () => {
    const options = {
      name: "Platform",
      value: "$14M",
      size: 14,
      minSize: 11,
      padding: 6,
      placement: "centre",
      measure: (text: string, size: number) => text.length * size * 0.6,
    } as const;
    const from = fitLabel(square, options);
    const to = fitLabel(hexagon, options);
    assert.ok(from && to);
    const pair = pairConvex(square, hexagon);
    for (let t = 0; t <= 1; t += 0.1) {
      const label = {
        ...to,
        x: from.x + (to.x - from.x) * t,
        y: from.y + (to.y - from.y) * t,
      };
      assert.ok(labelInside(interpolatePair(pair, t), label));
    }
  });
});

describe("fitLabel", () => {
  it("drops the value, then the label, as a cell gets too small", () => {
    const keyFor = (width: number, height: number) =>
      fitLabel(
        shapeToPolygon(
          roundedCell(rectPolygon({ x: 0, y: 0, width, height }), 2, 4).shape
        ),
        {
          name: "Cloud hosting",
          value: "$9.8M",
          size: 12,
          minSize: 12,
          padding: 4,
          placement: "corner",
          measure: (text, size) => text.length * size * 0.6,
        }
      )?.key ?? null;
    assert.equal(keyFor(160, 80), "name+value");
    assert.equal(keyFor(80, 80), "wrap+value");
    assert.equal(keyFor(160, 32), "name");
    assert.equal(keyFor(40, 20), null);
  });
});

describe("buildHierarchy", () => {
  it("sorts siblings by value but remembers their place in the data", () => {
    const data = group("Root", [1, 5, 0, 3]);
    const order = (sort: boolean) =>
      buildHierarchy(data, sort)
        .nodes.slice(1)
        .map(({ value, position }) => [value, position]);
    assert.deepEqual(order(true), [
      [5, 1],
      [3, 3],
      [1, 0],
    ]);
    assert.deepEqual(order(false), [
      [1, 0],
      [5, 1],
      [3, 3],
    ]);
  });

  it("gives siblings with the same name their own ids", () => {
    const { nodes, byId } = buildHierarchy({
      name: "Root",
      children: [
        { name: "Other", value: 2 },
        { name: "Other", value: 1 },
      ],
    });
    assert.equal(byId.size, nodes.length);
  });
});

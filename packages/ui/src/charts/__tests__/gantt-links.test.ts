import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ganttSegmentProgress } from "../gantt/gantt-bars";
import { layoutRow } from "../gantt/gantt-chart";
import { ganttNearStart } from "../gantt/gantt-connect";
import {
  ganttElbowPath,
  ganttEndDirection,
  ganttLinkGeometry,
  ganttLinkMidpoint,
  ganttLinkPoints,
  ganttTrimEnd,
} from "../gantt/gantt-links";
import {
  ganttHorizon,
  ganttPanBounds,
  ganttPinchFactor,
  ganttPinchView,
} from "../gantt/gantt-pan";
import { normalizeGanttRows } from "../gantt/gantt-rows";
import { ganttWeekendRuns } from "../gantt/gantt-weekends";

const opts = { stub: 10, rowHeight: 40 };

describe("ganttLinkPoints", () => {
  it("routes finish → start with one vertical run when there is room", () => {
    const points = ganttLinkPoints(
      { x0: 100, y0: 20, x1: 200, y1: 100, type: "FS" },
      opts
    );
    assert.deepEqual(points, [
      [100, 20],
      [110, 20],
      [110, 100],
      [200, 100],
    ]);
  });

  it("turns back along the row boundary when the successor starts earlier", () => {
    const points = ganttLinkPoints(
      { x0: 200, y0: 20, x1: 150, y1: 100, type: "FS" },
      opts
    );
    assert.deepEqual(points, [
      [200, 20],
      [210, 20],
      [210, 40],
      [140, 40],
      [140, 100],
      [150, 100],
    ]);
  });

  it("drops onto back-to-back successors instead of zigzagging", () => {
    const points = ganttLinkPoints(
      { x0: 100, y0: 20, x1: 102, y1: 60, type: "FS" },
      { ...opts, dropInto: 9 }
    );
    assert.deepEqual(points, [
      [100, 20],
      [112, 20],
      [112, 51],
    ]);
    assert.deepEqual(ganttEndDirection(points), [0, 1]);
    assert.deepEqual(ganttTrimEnd(points, 5).at(-1), [112, 46]);
  });

  it("still detours when the successor starts well before", () => {
    const points = ganttLinkPoints(
      { x0: 200, y0: 20, x1: 150, y1: 100, type: "FS" },
      { ...opts, dropInto: 9 }
    );
    assert.equal(points.length, 6);
  });

  it("runs start → start links left of both bars", () => {
    const points = ganttLinkPoints(
      { x0: 100, y0: 20, x1: 160, y1: 60, type: "SS" },
      opts
    );
    assert.equal(points[1]?.[0], 90);
    assert.equal(points[2]?.[0], 90);
  });
});

describe("ganttElbowPath", () => {
  it("draws sharp corners at radius 0", () => {
    assert.equal(
      ganttElbowPath(
        [
          [0, 0],
          [10, 0],
          [10, 10],
        ],
        0
      ),
      "M0,0L10,0L10,10"
    );
  });

  it("caps the radius at half the shorter leg", () => {
    assert.equal(
      ganttElbowPath(
        [
          [0, 0],
          [4, 0],
          [4, 20],
        ],
        8
      ),
      "M0,0L2,0Q4,0 4,2L4,20"
    );
  });

  it("drops collinear points", () => {
    assert.equal(
      ganttElbowPath(
        [
          [0, 0],
          [5, 0],
          [10, 0],
        ],
        6
      ),
      "M0,0L10,0"
    );
  });

  it("chamfers bevel corners with a straight cut", () => {
    assert.equal(
      ganttElbowPath(
        [
          [0, 0],
          [10, 0],
          [10, 10],
        ],
        4,
        "bevel"
      ),
      "M0,0L6,0L10,4L10,10"
    );
  });
});

describe("ganttWeekendRuns", () => {
  it("merges consecutive weekend days into one band", () => {
    // Day 0 is a Tuesday (Dec 1 2026): Sat/Sun are days 4–5 and 11–12.
    const dow = (day: number) => (2 + day) % 7;
    assert.deepEqual(ganttWeekendRuns(0, 14, dow, [6, 0]), [
      { from: 4, to: 6 },
      { from: 11, to: 13 },
    ]);
  });
});

describe("ganttSegmentProgress", () => {
  const today = new Date(2026, 11, 1);
  const row = (datum: Record<string, unknown>) => {
    const [normalized] = normalizeGanttRows([datum]);
    if (!normalized) {
      throw new Error("no row");
    }
    return layoutRow(normalized, 0, today);
  };

  it("spreads row progress over the row's span", () => {
    const layout = row({
      id: "a",
      segments: [
        { start: "2026-12-01", end: "2026-12-05" },
        { start: "2026-12-05", end: "2026-12-09" },
      ],
      progress: 0.75,
    });
    const [a, b] = layout.segments;
    assert.ok(a && b && layout.start !== null);
    assert.equal(
      ganttSegmentProgress(a, layout.row, layout.start, layout.end),
      1
    );
    assert.equal(
      ganttSegmentProgress(b, layout.row, layout.start, layout.end),
      0.5
    );
  });

  it("prefers a segment's own progress", () => {
    const layout = row({
      id: "a",
      segments: [{ start: "2026-12-01", end: "2026-12-05", progress: 0.2 }],
      progress: 0.9,
    });
    const [a] = layout.segments;
    assert.ok(a && layout.start !== null);
    assert.equal(
      ganttSegmentProgress(a, layout.row, layout.start, layout.end),
      0.2
    );
  });
});

describe("ganttPanBounds", () => {
  it("keeps the view inside the data extent plus padding", () => {
    // View 0–28; data runs day -40 → 100; pad 7.
    assert.deepEqual(ganttPanBounds({ start: -40, end: 100 }, 0, 28, 7), {
      min: -47,
      max: 79,
    });
  });

  it("always allows today's view (pan 0)", () => {
    assert.deepEqual(ganttPanBounds({ start: 5, end: 10 }, 0, 28, 0), {
      min: 0,
      max: 0,
    });
    assert.deepEqual(ganttPanBounds(null, 0, 28, 7), { min: 0, max: 0 });
  });
});

describe("ganttHorizon", () => {
  it("pads the view and snaps outward to chunk steps", () => {
    assert.deepEqual(ganttHorizon(3, 31, 10, 14), { start: -14, end: 42 });
  });

  it("stays put for small pans inside a chunk", () => {
    assert.deepEqual(ganttHorizon(4, 32, 10, 14), ganttHorizon(3, 31, 10, 14));
  });
});

describe("ganttNearStart", () => {
  // Bar starts at x 100, 36px days.
  it("shows on the first day and the day just before", () => {
    assert.equal(ganttNearStart(118, 100, 36), true);
    assert.equal(ganttNearStart(82, 100, 36), true);
  });

  it("hides further into the bar or further before it", () => {
    assert.equal(ganttNearStart(190, 100, 36), false);
    assert.equal(ganttNearStart(40, 100, 36), false);
  });
});

describe("ganttLinkGeometry", () => {
  it("bump curves leave and enter horizontally, short of the arrow", () => {
    const g = ganttLinkGeometry(
      { x0: 0, y0: 0, x1: 100, y1: 40, type: "FS" },
      { ...opts, curve: "bump", tip: 4 }
    );
    assert.equal(g.d, "M0,0C48,0 48,40 96,40");
    assert.deepEqual(g.end, [100, 40]);
    assert.deepEqual(g.dir, [1, 0]);
  });

  it("step links end where the route ends", () => {
    const g = ganttLinkGeometry(
      { x0: 100, y0: 20, x1: 200, y1: 100, type: "FS" },
      opts
    );
    assert.deepEqual(g.end, [200, 100]);
    assert.deepEqual(g.dir, [1, 0]);
  });
});

describe("ganttLinkMidpoint", () => {
  it("is halfway along a step route", () => {
    // Route: (100,20) → (110,20) → (110,100) → (200,100); length 180.
    assert.deepEqual(
      ganttLinkMidpoint(
        { x0: 100, y0: 20, x1: 200, y1: 100, type: "FS" },
        opts
      ),
      [110, 100]
    );
  });

  it("is the centre of a bump curve", () => {
    assert.deepEqual(
      ganttLinkMidpoint(
        { x0: 0, y0: 0, x1: 100, y1: 40, type: "FS" },
        { ...opts, curve: "bump" }
      ),
      [50, 20]
    );
  });
});

describe("ganttPinchView", () => {
  const base = { b0: 0, b1: 28, minSpan: 7, maxSpan: 180 };

  it("zooms around the anchor, keeping that day in place", () => {
    // View 0–28, pinch out ×0.5 around the middle → 7–21.
    const { zoom, pan } = ganttPinchView({
      ...base,
      t0: 0,
      t1: 28,
      factor: 0.5,
      anchor: 0.5,
    });
    const mid = 14;
    assert.equal(zoom, 0.5);
    assert.equal(mid + (0 - mid) * zoom + pan, 7);
  });

  it("clamps the span", () => {
    const { zoom } = ganttPinchView({
      ...base,
      t0: 0,
      t1: 28,
      factor: 0.01,
      anchor: 0,
    });
    assert.equal(zoom * 28, 7);
  });
});

describe("ganttPinchFactor", () => {
  it("is gentle and symmetric", () => {
    assert.ok(
      Math.abs(ganttPinchFactor(10) * ganttPinchFactor(-10) - 1) < 1e-9
    );
    assert.ok(ganttPinchFactor(500) === ganttPinchFactor(30));
    assert.ok(ganttPinchFactor(10) < 1.1);
  });
});

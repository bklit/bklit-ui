import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ganttZoomAnchor, ganttZoomRange } from "../gantt/gantt-viewport";

describe("ganttZoomRange", () => {
  it("keeps the anchor at the same fraction of the width", () => {
    // Anchor at 25% of [0, 40] → stays at 25% of the 20-wide result.
    assert.deepEqual(ganttZoomRange({ start: 0, end: 40 }, 20, 10), {
      start: 5,
      end: 25,
    });
  });

  it("clamps an off-screen anchor to the nearest edge", () => {
    assert.deepEqual(ganttZoomRange({ start: 0, end: 40 }, 20, -100), {
      start: 0,
      end: 20,
    });
  });
});

describe("ganttZoomAnchor", () => {
  it("prefers today when visible, then pointer, then centre", () => {
    const r = { start: 0, end: 10 };
    assert.equal(ganttZoomAnchor(r, { today: 3, pointer: 8 }), 3);
    assert.equal(ganttZoomAnchor(r, { today: 30, pointer: 8 }), 8);
    assert.equal(ganttZoomAnchor(r, { today: 30 }), 5);
  });
});

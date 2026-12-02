import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { layoutRow } from "../gantt/gantt-chart";
import { normalizeGanttRows } from "../gantt/gantt-rows";

const today = new Date(2026, 11, 1);
const layout = (row: Record<string, unknown>) => {
  const [normalized] = normalizeGanttRows([row]);
  if (!normalized) {
    throw new Error("no row");
  }
  return layoutRow(normalized, 0, today);
};

describe("layoutRow", () => {
  it("gives a same-day segment one day of width", () => {
    const { segments } = layout({
      id: "a",
      name: "A",
      start: "2026-12-05",
      end: "2026-12-05",
    });
    assert.deepEqual(
      segments.map((s) => [s.from, s.to]),
      [[4, 5]]
    );
  });

  it("ends at the latest segment end, not the last segment's start order", () => {
    const row = layout({
      id: "a",
      name: "A",
      segments: [
        { start: "2026-12-01", end: "2026-12-31" },
        { start: "2026-12-05", end: "2026-12-10" },
      ],
    });
    assert.equal(row.end, 30);
  });

  it("is open-ended when any segment is", () => {
    const row = layout({
      id: "a",
      name: "A",
      segments: [
        { start: "2026-12-01", end: null },
        { start: "2026-12-05", end: "2026-12-10" },
      ],
    });
    assert.equal(row.end, null);
  });

  it("records which segment ends the row", () => {
    const { endSegment } = layout({
      id: "a",
      name: "A",
      segments: [
        { start: "2026-12-01", end: "2026-12-20" },
        { start: "2026-12-05", end: "2026-12-08" },
      ],
    });
    assert.equal(endSegment, 0);
  });
});

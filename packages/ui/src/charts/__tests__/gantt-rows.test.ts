import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { normalizeGanttRows } from "../gantt/gantt-rows";

describe("normalizeGanttRows", () => {
  it("turns start/end into one segment and keeps open ends", () => {
    const [row] = normalizeGanttRows([
      { id: "a", name: "A", start: "2026-12-01", end: null, progress: 1.4 },
    ]);
    assert.equal(row?.segments.length, 1);
    assert.equal(row?.segments[0]?.end, null);
    assert.equal(row?.segments[0]?.start.getDate(), 1); // local date, not UTC
    assert.equal(row?.progress, 1);
  });

  it("prefers segments, sorts them, and drops invalid ones", () => {
    const [row] = normalizeGanttRows([
      {
        id: "s",
        name: "S",
        start: "2020-01-01",
        segments: [
          { start: "2026-12-10", end: null, kind: "active" },
          { start: "2026-12-01", end: "2026-12-10", kind: "trial" },
          { start: "2026-12-05", end: "2026-12-01" }, // end before start
          { start: "nope" },
        ],
      },
    ]);
    assert.deepEqual(
      row?.segments.map((s) => s.kind),
      ["trial", "active"]
    );
  });

  it("ignores undefined key overrides", () => {
    const [row] = normalizeGanttRows(
      [{ id: "a", name: "A", start: "2026-12-01" }],
      {
        idKey: undefined,
        nameKey: undefined,
      }
    );
    assert.equal(row?.id, "a");
    assert.equal(row?.name, "A");
  });

  it("normalizes string and object dependencies; honours custom keys", () => {
    const [row] = normalizeGanttRows(
      [
        {
          key: 7,
          title: "T",
          from: "2026-12-01",
          to: "2026-12-03",
          deps: ["a", { id: "b", type: "SS", lag: 2 }, 42],
        },
      ],
      {
        idKey: "key",
        nameKey: "title",
        startKey: "from",
        endKey: "to",
        dependenciesKey: "deps",
      }
    );
    assert.equal(row?.id, "7");
    assert.equal(row?.name, "T");
    assert.deepEqual(row?.dependencies, [
      { id: "a", type: "FS", lag: 0 },
      { id: "b", type: "SS", lag: 2 },
    ]);
  });
});

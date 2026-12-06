import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  GANTT_SCALES,
  ganttDayOffset,
  ganttRevealStart,
  ganttScaleViewport,
  ganttTierOpacity,
  ganttTierTicks,
} from "../gantt/gantt-scales";

const ymd = (d: Date) =>
  `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

describe("ganttRevealStart", () => {
  it("month reveal starts on the 1st of the previous month, across years", () => {
    assert.equal(
      ymd(ganttRevealStart("month", new Date(2027, 0, 15))),
      "2026-12-1"
    );
  });

  it("week reveal goes back exactly 7 days", () => {
    assert.equal(
      ymd(ganttRevealStart("week", new Date(2026, 11, 1, 18))),
      "2026-11-24"
    );
  });
});

describe("ganttScaleViewport", () => {
  it("keeps the right edge fixed when revealing", () => {
    const today = new Date(2026, 11, 1);
    const closed = ganttScaleViewport(GANTT_SCALES.month, today, false);
    const open = ganttScaleViewport(GANTT_SCALES.month, today, true);
    assert.equal(ymd(closed.start), "2026-12-1");
    assert.equal(ymd(open.start), "2026-11-1");
    assert.equal(closed.end.getTime(), open.end.getTime());
    assert.equal(ganttDayOffset(today, closed.end), 28);
  });
});

describe("ganttTierOpacity", () => {
  it("ramps linearly between min and min × fade, clamped", () => {
    assert.equal(ganttTierOpacity("day", 10), 0);
    assert.equal(ganttTierOpacity("day", 40), 0);
    assert.ok(Math.abs(ganttTierOpacity("day", 45) - 0.5) < 1e-9);
    assert.equal(ganttTierOpacity("day", 200), 1);
  });

  it("scales by the tier's unit length", () => {
    // 12px/day → a week is 84px, past the week ramp (56 → 70).
    assert.equal(ganttTierOpacity("week", 12), 1);
  });
});

describe("ganttTierTicks", () => {
  it("snaps weeks to Mondays and months to the 1st, inclusive of end", () => {
    const start = new Date(2026, 10, 26); // Thu
    const end = new Date(2026, 11, 14); // Mon
    assert.deepEqual(ganttTierTicks("week", start, end).map(ymd), [
      "2026-11-30",
      "2026-12-7",
      "2026-12-14",
    ]);
    assert.deepEqual(ganttTierTicks("month", start, end).map(ymd), [
      "2026-12-1",
    ]);
  });

  it("counts calendar days across a DST change", () => {
    const days = ganttTierTicks(
      "day",
      new Date(2026, 2, 28),
      new Date(2026, 2, 31)
    );
    assert.equal(days.length, 4);
    assert.equal(
      ganttDayOffset(new Date(2026, 2, 28), new Date(2026, 2, 31)),
      3
    );
  });
});

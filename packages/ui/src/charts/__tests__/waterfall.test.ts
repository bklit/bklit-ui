import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { WATERFALL_COLORS, waterfallData } from "../waterfall";

describe("waterfallData", () => {
  it("floats each change on the running total", () => {
    const rows = waterfallData([
      { name: "Revenue", value: 100 },
      { name: "Costs", value: -30 },
      { name: "Refunds", value: -10 },
    ]);
    assert.deepEqual(
      rows.map((r) => [r.waterfallStart, r.waterfallEnd, r.waterfallKind]),
      [
        [0, 100, "increase"],
        [100, 70, "decrease"],
        [70, 60, "decrease"],
      ]
    );
    assert.equal(rows[1]?.waterfallColor, WATERFALL_COLORS.decrease);
  });

  it("draws totals from zero, setting or showing the running total", () => {
    const rows = waterfallData(
      [
        { label: "Open", amount: 50, isTotal: true },
        { label: "Sales", amount: 20 },
        { label: "Close", isTotal: true },
        { label: "Fees", amount: null },
      ],
      { valueKey: "amount", totalKey: "isTotal", colors: { total: "blue" } }
    );
    assert.deepEqual(
      rows.map((r) => [r.waterfallStart, r.waterfallEnd, r.waterfallKind]),
      [
        [0, 50, "total"],
        [50, 70, "increase"],
        [0, 70, "total"],
        [70, 70, "increase"],
      ]
    );
    assert.equal(rows[0]?.waterfallColor, "blue");
    assert.equal(rows[1]?.label, "Sales");
  });
});

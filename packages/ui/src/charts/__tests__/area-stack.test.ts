import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { areaStackKeys, stackAreaData } from "../area-stack";

const a = areaStackKeys("a");
const b = areaStackKeys("b");

describe("stackAreaData", () => {
  it("stacks series bottom-up in order and keeps raw values", () => {
    const [row] = stackAreaData(
      [{ a: 2, b: 3 }],
      [{ dataKey: "a" }, { dataKey: "b" }]
    );
    assert.equal(row?.a, 2);
    assert.deepEqual([row?.[a.base], row?.[a.top]], [0, 2]);
    assert.deepEqual([row?.[b.base], row?.[b.top]], [2, 5]);
  });

  it("stacks negatives down from zero and treats missing as 0", () => {
    const [row] = stackAreaData(
      [{ a: -2, b: null }],
      [{ dataKey: "a" }, { dataKey: "b" }]
    );
    assert.deepEqual([row?.[a.base], row?.[a.top]], [0, -2]);
    assert.deepEqual([row?.[b.base], row?.[b.top]], [0, 0]);
  });

  it("normalises each row to 0–1 with expand", () => {
    const [row] = stackAreaData(
      [{ a: 1, b: 3 }],
      [{ dataKey: "a" }, { dataKey: "b" }],
      "expand"
    );
    assert.deepEqual([row?.[a.top], row?.[b.top]], [0.25, 1]);
  });

  it("stacks each y-axis separately", () => {
    const [row] = stackAreaData(
      [{ a: 2, b: 3 }],
      [{ dataKey: "a" }, { dataKey: "b", yAxisId: "right" }]
    );
    assert.equal(row?.[b.base], 0);
  });
});

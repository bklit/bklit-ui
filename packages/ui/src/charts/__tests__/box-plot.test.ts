import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { boxPlotData, boxPlotStats } from "../box-plot";

describe("boxPlotStats", () => {
  it("computes quartiles, Tukey whiskers and outliers", () => {
    const stats = boxPlotStats([1, 2, 3, 4, 5, 6, 7, 8, 100]);
    assert.equal(stats.boxQ1, 3);
    assert.equal(stats.boxMedian, 5);
    assert.equal(stats.boxQ3, 7);
    assert.equal(stats.boxMin, 1);
    assert.equal(stats.boxMax, 8);
    assert.deepEqual(stats.boxOutliers, [100]);
    assert.equal(stats.boxCount, 9);
  });

  it("runs whiskers to the extremes with minmax", () => {
    const stats = boxPlotStats([1, 2, 3, 4, 5, 6, 7, 8, 100], "minmax");
    assert.equal(stats.boxMax, 100);
    assert.deepEqual(stats.boxOutliers, []);
  });
});

describe("boxPlotData", () => {
  it("keeps row fields and skips non-numeric samples", () => {
    const [row] = boxPlotData(
      [{ group: "A", samples: [4, "x", 2, Number.NaN, 6] }],
      { valuesKey: "samples" }
    );
    assert.equal(row?.group, "A");
    assert.equal(row?.boxMedian, 4);
    assert.equal(row?.boxCount, 3);
  });
});

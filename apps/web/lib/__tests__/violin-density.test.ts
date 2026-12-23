import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  finiteSorted,
  shareNear,
  type ViolinPoint,
  violinBandwidth,
  violinData,
  violinDensity,
  violinWidthAt,
} from "../../app/(dev)/lab/violin/density";
import {
  boxOutline,
  outlinePath,
  violinOutline,
} from "../../app/(dev)/lab/violin/geometry";

/** Evenly spread quantiles of a bell curve around `mean`. */
function bell(mean: number, spread: number, n = 60): number[] {
  return Array.from({ length: n }, (_, i) => {
    const p = (i + 0.5) / n;
    return mean + spread * Math.log(p / (1 - p));
  });
}

function area(points: { value: number; density: number }[]): number {
  return points.slice(1).reduce((sum, p, i) => {
    const prev = points[i] as { value: number; density: number };
    return sum + ((p.density + prev.density) / 2) * (p.value - prev.value);
  }, 0);
}

const isNear = (actual: number, expected: number, tolerance: number) =>
  Math.abs(actual - expected) <= tolerance;

describe("violinBandwidth", () => {
  it("matches R's bw.nrd0 and bw.nrd", () => {
    // sd 3.02765, IQR 4.5 / 1.34 = 3.35821, n^-0.2 = 0.630957
    const samples = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    assert.ok(isNear(violinBandwidth(samples, "silverman"), 1.719_29, 1e-4));
    assert.ok(isNear(violinBandwidth(samples, "scott"), 2.024_95, 1e-4));
  });

  it("falls back to the deviation when the middle half is one value", () => {
    assert.ok(violinBandwidth([5, 5, 5, 5, 5, 5, 5, 20]) > 0);
  });
});

describe("violinDensity", () => {
  it("covers an area of one with either kernel", () => {
    for (const kernel of ["gaussian", "epanechnikov"] as const) {
      const { points } = violinDensity(bell(100, 8), { kernel, cut: 4 });
      assert.ok(isNear(area(points), 1, 0.01));
    }
  });

  it("keeps the mass that a bound would cut off", () => {
    const samples = bell(100, 8)
      .map((v) => Math.abs(v - 100))
      .sort((a, b) => a - b);
    const { points } = violinDensity(samples, {
      bounds: [0, Number.POSITIVE_INFINITY],
      cut: 4,
    });
    assert.equal(points[0]?.value, 0);
    assert.ok(isNear(area(points), 1, 0.01));
  });

  it("trims to the data range with cut 0", () => {
    const { points } = violinDensity([10, 12, 13, 15, 19], { cut: 0 });
    assert.equal(points[0]?.value, 10);
    assert.equal(points.at(-1)?.value, 19);
  });

  it("still finds a narrow peak next to a far outlier", () => {
    const samples = [...bell(50, 0.5), 5000];
    const { points, bandwidth } = violinDensity(samples);
    const peak = points.reduce((a, b) => (b.density > a.density ? b : a));
    assert.ok(isNear(peak.value, 50, bandwidth));
    assert.ok(isNear(area(points), 1, 0.05));
  });
});

describe("violinData", () => {
  it("adds the violin on top of the box plot fields", () => {
    const [row] = violinData([{ name: "a", values: bell(10, 2) }]);
    assert.ok(isNear(Number(row?.boxMedian), 10, 1e-6));
    const shape = row?.violinShape as ViolinPoint[];
    assert.equal(shape.length, 128);
    assert.equal(Math.max(...shape.map((p) => p.width)), 1);
    assert.equal(row?.violinLow, shape[0]?.value);
  });

  it("handles empty, tiny, constant and non-finite rows", () => {
    const [empty, tiny, constant, dirty] = violinData([
      { values: [] },
      { values: [4, 6] },
      { values: [7, 7, 7, 7, 7, 7] },
      { values: [1, Number.NaN, 2, null, 3, Number.POSITIVE_INFINITY, 4, 5] },
    ]);
    assert.equal(empty?.violinShape, null);
    assert.equal(empty?.violinHigh, null);
    assert.equal(tiny?.violinShape, null);
    assert.deepEqual([tiny?.violinLow, tiny?.violinHigh], [4, 6]);
    const flat = constant?.violinShape as ViolinPoint[];
    assert.ok(flat.every((p) => p.value === 7 && p.width === 1));
    assert.deepEqual(dirty?.violinSamples, [1, 2, 3, 4, 5]);
  });

  it("compares widths by area or count across rows and series", () => {
    const widest = (shape: unknown) =>
      Math.max(...(shape as ViolinPoint[]).map((p) => p.width));
    const rows = [{ a: bell(10, 1, 80), b: bell(10, 2, 40) }];
    const valuesKey = ["a", "b"];
    const [byArea] = violinData(rows, { valuesKey, scale: "area" });
    const [byCount] = violinData(rows, { valuesKey, scale: "count" });
    assert.equal(widest(byArea?.aViolinShape), 1);
    const areaShare = widest(byArea?.bViolinShape);
    assert.ok(areaShare > 0.35 && areaShare < 0.65);
    assert.ok(isNear(widest(byCount?.bViolinShape), areaShare / 2, 1e-9));
  });
});

describe("reading a violin", () => {
  it("interpolates its width and is zero past the ends", () => {
    const shape = [
      { value: 0, density: 0, width: 0 },
      { value: 10, density: 1, width: 1 },
    ];
    assert.equal(violinWidthAt(shape, 2.5), 0.25);
    assert.equal(violinWidthAt(shape, 11), 0);
  });

  it("counts samples near a value", () => {
    assert.equal(shareNear(finiteSorted([3, 1, 2, 9]), 2, 1), 0.75);
    assert.equal(shareNear([], 2, 1), 0);
  });
});

describe("outlines", () => {
  it("fold into a box with the same number of points", () => {
    const [row] = violinData([{ values: [...bell(50, 0.5), 5000] }]);
    const shape = row?.violinShape as ViolinPoint[];
    const lane = { from: 0, width: 40 };
    const violin = violinOutline(shape, (v) => 500 - v / 10, lane, "both");
    const box = { min: 498, q1: 496, q3: 480, max: 470 };
    const folded = boxOutline(
      shape,
      { q1: Number(row?.boxQ1), q3: Number(row?.boxQ3) },
      box,
      lane,
      4
    );
    assert.equal(folded.positions.length, violin.positions.length);
    assert.equal(folded.positions[0], box.min);
    assert.equal(folded.positions.at(-1), box.max);
    assert.equal(Math.max(...folded.start), 20);
    // Never doubles back on the way from one whisker to the other.
    assert.ok(
      folded.positions.every(
        (at, i, all) => i === 0 || at <= (all[i - 1] ?? at)
      )
    );
    assert.equal(
      outlinePath(folded, false).split("L").length,
      outlinePath(violin, false).split("L").length
    );
  });
});

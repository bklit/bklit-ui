import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  collectBarValueExtents,
  computeDivergingStackOffsets,
  domainsEqual,
  isReferenceAreaVisiblePhase,
  mergeYDomainRecords,
  niceYDomain,
  resolveBarValueDomain,
  resolveComposedBarValueDomain,
  resolveFixedBarValueDomain,
  shouldTweenYDomain,
  stackSegmentPosition,
} from "../y-domain-utils";

describe("shouldTweenYDomain", () => {
  it("skips tween when both endpoints move less than 2% of span", () => {
    assert.equal(shouldTweenYDomain([0, 100], [1, 101]), false);
  });

  it("tweens when min endpoint shifts enough", () => {
    assert.equal(shouldTweenYDomain([0, 100], [5, 100]), true);
  });

  it("tweens when max endpoint shifts enough", () => {
    assert.equal(shouldTweenYDomain([0, 100], [0, 110]), true);
  });
});

describe("niceYDomain", () => {
  it("expands raw domain to nice tick boundaries", () => {
    const [min, max] = niceYDomain([13, 87]);
    assert.ok(min <= 13);
    assert.ok(max >= 87);
  });
});

describe("mergeYDomainRecords", () => {
  it("normalizes axis ids and merges maps", () => {
    const merged = mergeYDomainRecords({ left: [0, 100] }, { right: [10, 50] });
    assert.deepEqual(merged.left, [0, 100]);
    assert.deepEqual(merged.right, [10, 50]);
  });
});

describe("domainsEqual", () => {
  it("returns true when axis domains match", () => {
    assert.equal(domainsEqual({ left: [0, 100] }, { left: [0, 100] }), true);
  });

  it("returns false when any endpoint differs", () => {
    assert.equal(domainsEqual({ left: [0, 100] }, { left: [0, 110] }), false);
  });
});

describe("isReferenceAreaVisiblePhase", () => {
  it("shows reference areas during ready reveal phases", () => {
    assert.equal(isReferenceAreaVisiblePhase("ready"), true);
    assert.equal(isReferenceAreaVisiblePhase("revealing"), true);
    assert.equal(isReferenceAreaVisiblePhase("gridTweenReady"), true);
  });

  it("hides reference areas during loading and exit phases", () => {
    assert.equal(isReferenceAreaVisiblePhase("loading"), false);
    assert.equal(isReferenceAreaVisiblePhase("exiting"), false);
    assert.equal(isReferenceAreaVisiblePhase("exitingReady"), false);
    assert.equal(isReferenceAreaVisiblePhase("gridTweenLoading"), false);
    assert.equal(isReferenceAreaVisiblePhase("revealingLoading"), false);
  });
});

describe("resolveBarValueDomain", () => {
  it("keeps the zero-anchored [0, max * 1.1] domain for non-negative data", () => {
    assert.deepEqual(resolveBarValueDomain({ minValue: 5, maxValue: 200 }), [
      0,
      200 * 1.1,
    ]);
  });

  it("falls back to [0, 110] when there is no positive value", () => {
    assert.deepEqual(resolveBarValueDomain({ minValue: 0, maxValue: 0 }), [
      0,
      100 * 1.1,
    ]);
  });

  it("extends below zero for mixed data", () => {
    const [min, max] = resolveBarValueDomain({ minValue: -50, maxValue: 150 });
    assert.ok(min < -50);
    assert.ok(max > 150);
  });

  it("keeps zero in the domain when every value is negative", () => {
    const [min, max] = resolveBarValueDomain({ minValue: -12, maxValue: -5 });
    assert.ok(min < -12);
    assert.equal(max, 0);
  });
});

describe("collectBarValueExtents", () => {
  const data = [
    { a: 60, b: 40 },
    { a: 30, b: 90 },
  ];

  it("uses single values for grouped bars", () => {
    assert.deepEqual(collectBarValueExtents(data, ["a", "b"], false), {
      minValue: 30,
      maxValue: 90,
    });
  });

  it("uses stack totals for stacked bars", () => {
    assert.deepEqual(collectBarValueExtents(data, ["a", "b"], true), {
      minValue: 0,
      maxValue: 120,
    });
  });

  it("totals each side separately for mixed-sign stacks", () => {
    const mixed = [{ a: 50, b: -20, c: 30, d: -10 }];
    assert.deepEqual(
      collectBarValueExtents(mixed, ["a", "b", "c", "d"], true),
      {
        minValue: -30,
        maxValue: 80,
      }
    );
  });
});

describe("computeDivergingStackOffsets", () => {
  it("matches the running total for all-positive stacks", () => {
    const offsets = computeDivergingStackOffsets(
      [{ a: 10, b: 20, c: 5 }],
      ["a", "b", "c"]
    );
    assert.deepEqual(
      [...(offsets.get(0) ?? [])],
      [
        ["a", 0],
        ["b", 10],
        ["c", 30],
      ]
    );
  });

  it("stacks negatives down from zero", () => {
    const offsets = computeDivergingStackOffsets(
      [{ a: -10, b: -20 }],
      ["a", "b"]
    );
    assert.deepEqual(
      [...(offsets.get(0) ?? [])],
      [
        ["a", 0],
        ["b", -10],
      ]
    );
  });

  it("stacks each sign independently in mixed rows", () => {
    const offsets = computeDivergingStackOffsets(
      [{ a: 10, b: -5, c: 20, d: -15 }],
      ["a", "b", "c", "d"]
    );
    assert.deepEqual(
      [...(offsets.get(0) ?? [])],
      [
        ["a", 0],
        ["b", 0],
        ["c", 10],
        ["d", -5],
      ]
    );
  });
});

describe("stackSegmentPosition", () => {
  it("counts only same-sign segments in a mixed stack", () => {
    const row = { a: 10, b: -5, c: 20, d: -15 };
    const keys = ["a", "b", "c", "d"];
    assert.deepEqual(stackSegmentPosition(row, keys, "c"), {
      index: 1,
      isLast: true,
    });
    assert.deepEqual(stackSegmentPosition(row, keys, "b"), {
      index: 0,
      isLast: false,
    });
  });
});

describe("resolveComposedBarValueDomain", () => {
  it("matches the zero-anchored domain for positive bars", () => {
    assert.deepEqual(
      resolveComposedBarValueDomain([{ a: 10, b: 30 }], ["a"], ["b"], false),
      [0, 33]
    );
  });

  it("keeps zero in view when every bar is negative", () => {
    const [min, max] = resolveComposedBarValueDomain(
      [{ a: -40 }, { a: -10 }],
      ["a"],
      [],
      false
    );
    assert.equal(min, -42);
    assert.equal(max, 2);
  });

  it("uses diverging totals for stacked bars", () => {
    const [min, max] = resolveComposedBarValueDomain(
      [{ a: 60, b: -20, c: 40 }],
      ["a", "b", "c"],
      [],
      true
    );
    assert.equal(min, -26);
    assert.equal(max, 106);
  });
});

describe("resolveFixedBarValueDomain", () => {
  const extents = { minValue: 42, maxValue: 97 };

  it("keeps fixed ends exactly as given", () => {
    assert.deepEqual(resolveFixedBarValueDomain(extents, [0, 95]), [0, 95]);
  });

  it("fits an auto end to the data on a round number", () => {
    const [min, max] = resolveFixedBarValueDomain(extents, ["auto", "auto"]);
    assert.ok(min > 0 && min < 42);
    assert.ok(max >= 97 && max <= 110);
    assert.equal(min % 5, 0);
    assert.equal(max % 5, 0);
  });

  it("mixes a fixed end with an auto one", () => {
    const [min, max] = resolveFixedBarValueDomain(extents, [0, "auto"]);
    assert.equal(min, 0);
    assert.ok(max >= 97);
  });
});

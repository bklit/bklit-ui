import assert from "node:assert/strict";
import { describe, it } from "node:test";
import type { MultiPoint } from "geojson";
import {
  MIN_DOT_SPACING,
  patternBaseSpacing,
  surfaceGeometry,
} from "../globe/globe-surface-pattern";

const dotCount = (
  spacing: number,
  boxes?: Parameters<typeof surfaceGeometry>[3]
) =>
  (surfaceGeometry("dots", spacing, undefined, boxes) as MultiPoint).coordinates
    .length;

describe("globe surface pattern", () => {
  it("clamps dot spacing so the world lattice stays light", () => {
    assert.equal(patternBaseSpacing("dots", 0.5), MIN_DOT_SPACING);
    assert.equal(patternBaseSpacing("diagonal", 0.1), 0.25);
    assert.equal(patternBaseSpacing("diagonal", 1), 1);
    assert.ok(dotCount(patternBaseSpacing("dots", 0.5)) < 10_000);
  });

  it("only places dots inside the patterned boxes, across the antimeridian", () => {
    const all = dotCount(MIN_DOT_SPACING);
    const boxed = dotCount(MIN_DOT_SPACING, [
      [
        [170, -20],
        [-170, 0],
      ],
    ]);
    assert.ok(boxed > 0);
    assert.ok(boxed < all / 20);
    assert.equal(dotCount(MIN_DOT_SPACING, []), 0);
  });
});

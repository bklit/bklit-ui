import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  arcProgress,
  areaDitherPath,
  barDitherPath,
  bayerMatrix,
  d3Angle,
  ditherFieldPath,
  resolveDither,
} from "../dither/dither-core";

const cellCount = (d: string) => (d.match(/M/g) ?? []).length;

describe("bayerMatrix", () => {
  it("holds every threshold once, inside (0, 1)", () => {
    const values = bayerMatrix(8).flat();
    assert.equal(new Set(values).size, 64);
    assert.ok(values.every((v) => v > 0 && v < 1));
  });
});

describe("ditherFieldPath", () => {
  const field = (density: number) =>
    ditherFieldPath({
      x: 0,
      y: 0,
      width: 24,
      height: 24,
      cell: 3,
      density: () => density,
    });

  it("inks a share of cells that matches the density", () => {
    assert.equal(cellCount(field(0)), 0);
    assert.equal(cellCount(field(1)), 64);
    assert.equal(cellCount(field(0.5)), 32);
  });
});

describe("barDitherPath", () => {
  it("is solid at the value end and nearly empty at the base", () => {
    const d = barDitherPath(
      { x: 0, y: 0, width: 24, height: 48, dense: "top" },
      { cell: 3 }
    );
    const ys = [...d.matchAll(/M(-?[\d.]+) (-?[\d.]+)h/g)].map((m) =>
      Number(m[2])
    );
    const topRow = ys.filter((y) => y === 0).length;
    const bottomRow = ys.filter((y) => y === 45).length;
    assert.equal(topRow, 8);
    assert.ok(bottomRow <= 1);
  });
});

describe("areaDitherPath", () => {
  it("draws nothing for fewer than two points", () => {
    assert.equal(
      areaDitherPath([{ x: 0, y: 0, y0: 10 }], { width: 10, cell: 2 }),
      ""
    );
  });

  it("draws cells between the curve and the baseline", () => {
    const d = areaDitherPath(
      [
        { x: 0, y: 10, y0: 60 },
        { x: 60, y: 10, y0: 60 },
      ],
      { width: 60, cell: 3, relative: 1 }
    );
    assert.ok(cellCount(d) > 0);
  });
});

describe("angles", () => {
  it("follows d3: 0 at 12 o'clock, clockwise", () => {
    assert.equal(d3Angle(0, -1), 0);
    assert.ok(Math.abs(d3Angle(1, 0) - Math.PI / 2) < 1e-9);
  });

  it("measures progress along an arc from its start", () => {
    const start = -Math.PI / 2;
    assert.ok(Math.abs(arcProgress(0, start, Math.PI) - 0.5) < 1e-9);
  });
});

describe("resolveDither", () => {
  it("returns null when off and defaults when true", () => {
    assert.equal(resolveDither(false), null);
    assert.equal(resolveDither(true)?.cell, 3);
    assert.equal(resolveDither({ tint: 2 })?.tint, 1);
  });
});

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { computeSeriesBarLayout } from "../series-bar";
import {
  computeSeriesBarRevealClipPadding,
  computeSeriesBarWidth,
} from "../series-bar-layout";

describe("computeSeriesBarWidth", () => {
  it("caps grouped bar width to the slot", () => {
    const width = computeSeriesBarWidth({
      innerWidth: 400,
      dataLength: 12,
      columnWidth: 400 / 11,
      seriesCount: 2,
      composedBarGap: 4,
    });
    assert.ok(width >= 2);
    assert.ok(width <= 40);
  });
});

describe("computeSeriesBarRevealClipPadding", () => {
  it("uses half the bar width for a single stacked column", () => {
    assert.equal(
      computeSeriesBarRevealClipPadding({
        barWidth: 24,
        seriesCount: 3,
        stacked: true,
      }),
      12
    );
  });

  it("uses half the group width for grouped bars", () => {
    assert.equal(
      computeSeriesBarRevealClipPadding({
        barWidth: 20,
        seriesCount: 2,
        gap: 4,
      }),
      22
    );
  });
});

describe("computeSeriesBarLayout (stacked)", () => {
  // y = 100 - value: zero at 100px, +1 value per pixel upward.
  const yScale = (n: number) => 100 - n;
  const base = {
    stacked: true,
    rowIndex: 0,
    yScale,
    innerHeight: 200,
    xCenter: 50,
    barWidth: 10,
    seriesCount: 2,
    gap: 4,
    stackGap: 0,
    isLastSeries: false,
    seriesIndex: 0,
    radius: 0,
  };

  it("stacks a negative segment down from its offset", () => {
    const offsets = new Map([[0, new Map([["b", -10]])]]);
    const layout = computeSeriesBarLayout({
      ...base,
      composedStackOffsets: offsets,
      dataKey: "b",
      value: -20,
      seriesIndex: 1,
    });
    assert.equal(layout.valueY, 110);
    assert.equal(layout.barHeight, 20);
  });

  it("matches the positive-only layout for a positive segment", () => {
    const offsets = new Map([[0, new Map([["b", 30]])]]);
    const layout = computeSeriesBarLayout({
      ...base,
      composedStackOffsets: offsets,
      dataKey: "b",
      value: 20,
      seriesIndex: 1,
      stackGap: 2,
    });
    // Old formula: offsetY - (innerHeight' - valuePos) - seriesIndex * gap.
    assert.equal(layout.valueY, 70 - 20 - 2);
    assert.equal(layout.barHeight, 18);
  });
});

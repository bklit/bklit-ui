import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { chartCalloutGeometry } from "../chart-callout-geometry";

const base = {
  direction: "up-left" as const,
  flip: true,
  length: 28,
  shelf: 0,
  markerGap: 5,
  labelWidth: 80,
  innerWidth: 400,
};

describe("chartCalloutGeometry", () => {
  it("places an up-left label to the left of the point", () => {
    const g = chartCalloutGeometry(200, 100, base);
    assert.equal(g.textAnchor, "end");
    assert.ok(g.labelX < 200);
    assert.ok(g.labelY < 100);
  });

  it("flips to the right when the label would leave the left edge", () => {
    const g = chartCalloutGeometry(20, 100, base);
    assert.equal(g.textAnchor, "start");
    assert.ok(g.labelX > 20);
  });

  it("keeps the direction when flip is off", () => {
    const g = chartCalloutGeometry(20, 100, { ...base, flip: false });
    assert.equal(g.textAnchor, "end");
  });

  it("centres a vertical label above the point", () => {
    const g = chartCalloutGeometry(200, 100, { ...base, direction: "up" });
    assert.equal(g.textAnchor, "middle");
    assert.equal(g.labelX, 200);
    assert.equal(g.dominantBaseline, "auto");
  });
});

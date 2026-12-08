import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  parseReferenceAreaConfigsSignature,
  referenceAreaConfigsSignature,
} from "../reference-area-config";

describe("referenceAreaConfigsSignature", () => {
  it("round-trips configs, including non-finite bounds", () => {
    const configs = [
      { yAxisId: "left", y1: 10, y2: 20, axisLabelColor: "red" },
      { yAxisId: "right", y1: Number.NEGATIVE_INFINITY, y2: Number.NaN },
      { yAxisId: "left", y2: Number.POSITIVE_INFINITY },
    ];
    const parsed = parseReferenceAreaConfigsSignature(
      referenceAreaConfigsSignature(configs)
    );
    assert.deepEqual(parsed, configs);
  });

  it("gives the same signature for equal configs", () => {
    const make = () => [{ yAxisId: "left", y1: 0, y2: 5 }];
    assert.equal(
      referenceAreaConfigsSignature(make()),
      referenceAreaConfigsSignature(make())
    );
  });
});

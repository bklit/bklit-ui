import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { curveLinear } from "d3-shape";
import {
  decimateOhlcData,
  decimateTimeSeries,
  maxRenderPointsForWidth,
  ohlcBucketStartTimes,
} from "../decimate-time-series";
import {
  computeSeriesPathPoints,
  seriesPathFromPoints,
} from "../series-path-utils";

describe("decimateTimeSeries", () => {
  it("returns the original array when under the point budget", () => {
    const data = [{ v: 1 }, { v: 2 }, { v: 3 }];
    assert.equal(decimateTimeSeries(data, 10), data);
  });

  it("always keeps the first and last points", () => {
    const data = Array.from({ length: 100 }, (_, i) => ({ v: i }));
    const sampled = decimateTimeSeries(data, 20, ["v"]);
    assert.equal(sampled[0]?.v, 0);
    assert.equal(sampled.at(-1)?.v, 99);
    assert.equal(sampled.length, 20);
  });

  for (const [current, previous] of [
    [null, 10],
    [20, 0],
  ] as const) {
    it(`keeps both paths accurate at (${current}, ${previous}) when downsampling`, () => {
      const data = Array.from({ length: 365 }, (_, i) => ({
        date: new Date(i),
        current: i === 73 ? current : 10,
        previous: i === 73 ? previous : 10,
      }));
      const sampled = decimateTimeSeries(data, maxRenderPointsForWidth(240), [
        "current",
        "previous",
      ]);
      for (const key of ["current", "previous"] as const) {
        const points = computeSeriesPathPoints(
          sampled,
          (row) => row.date as Date,
          (date) => date.getTime(),
          (value) => value,
          key,
          false
        );
        const path = seriesPathFromPoints(points, curveLinear);
        const gap = key === "current" && current === null;
        assert.equal(path.split("M").length - 1, gap ? 2 : 1);
        const point = points.find((p) => p.x === 73);
        if (gap) {
          assert(point?.gap);
          assert(points.some((p) => p.x === 72));
          assert(points.some((p) => p.x === 74));
        } else {
          assert.equal(point?.y, key === "current" ? current : previous);
        }
      }
    });
  }

  it("keeps the first interior spike without duplicating the endpoint", () => {
    const data = Array.from({ length: 100 }, (_, i) => ({
      v: i === 1 ? -10 : 0,
    }));
    const sampled = decimateTimeSeries(data, 10, ["v"]);
    assert.equal(sampled[1]?.v, -10);
    assert.equal(new Set(sampled).size, 10);
  });

  it("keeps a spike shortly after a gap", () => {
    const data = Array.from({ length: 1000 }, (_, i) => {
      if (i < 333) {
        return { v: null };
      }
      return { v: i === 340 ? 100 : 10 };
    });
    const sampled = decimateTimeSeries(data, 64, ["v"]);
    assert(sampled.some((row) => row.v === 100));
  });

  it("preserves spikes in the series", () => {
    const data = Array.from({ length: 50 }, (_, i) => ({
      v: i === 25 ? 1000 : i,
    }));
    const sampled = decimateTimeSeries(data, 10, ["v"]);
    assert(sampled.some((point) => point.v === 1000));
  });
});

describe("decimateOhlcData", () => {
  it("preserves bucket high/low extremes", () => {
    const data = Array.from({ length: 100 }, (_, i) => ({
      date: new Date(i),
      open: i,
      high: i === 50 ? 999 : i + 5,
      low: i === 50 ? 1 : i - 5,
      close: i + 1,
    }));
    const sampled = decimateOhlcData(data, 10);
    assert(sampled.some((row) => row.high === 999));
    assert(sampled.some((row) => row.low === 1));
    assert.equal(sampled.length, 10);
  });
});

describe("ohlcBucketStartTimes", () => {
  it("pairs each decimated candle with its bucket's first row time", () => {
    const data = Array.from({ length: 10 }, (_, i) => ({
      date: new Date(i * 100),
      open: i,
      high: i + 1,
      low: i - 1,
      close: i,
    }));
    const sampled = decimateOhlcData(data, 4);
    const ends = sampled.map((row) => row.date.getTime());
    const starts = ohlcBucketStartTimes(
      data.map((row) => row.date.getTime()),
      ends
    );
    // Buckets [0,1] [2,3,4] [5,6] [7,8,9]: candles sit on the last row's time,
    // so the centre (start + end) / 2 is the bucket midpoint, not its end.
    assert.deepEqual(ends, [100, 400, 600, 900]);
    assert.deepEqual(starts, [0, 200, 500, 700]);
  });

  it("returns the end time when a bucket has no earlier source rows", () => {
    assert.deepEqual(ohlcBucketStartTimes([], [5, 10]), [5, 10]);
    assert.deepEqual(ohlcBucketStartTimes([5, 10], [5, 10]), [5, 10]);
  });
});

describe("maxRenderPointsForWidth", () => {
  it("returns at least 64 points", () => {
    assert.equal(maxRenderPointsForWidth(10), 64);
  });

  it("scales with chart width", () => {
    assert.equal(maxRenderPointsForWidth(400), 600);
  });
});

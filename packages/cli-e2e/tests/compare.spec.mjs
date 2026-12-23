import { expect, test } from "@playwright/test";
import { CASES } from "../lib/cases.mjs";
import { readResult } from "../lib/results.mjs";

test("every app draws the same chart", async () => {
  const results = await Promise.all(CASES.map(({ id }) => readResult(id)));
  const drawn = results.filter(({ status }) => status === "passed");
  expect(drawn.length).toBeGreaterThan(0);
  const [first] = drawn;
  expect(first.paths.length).toBeGreaterThan(0);
  for (const { paths, height } of drawn) {
    expect(paths).toEqual(first.paths);
    expect(height).toBe(first.height);
  }
});

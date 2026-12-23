import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { dayOf } from "@/components/changelog/changelog-scene";
import {
  buildAxis,
  buildCurve,
} from "@/components/changelog/changelog-timeline";

const root = join(import.meta.dirname, "../..");
const imagePattern = /^image: (\/changelog\/(.+)\.svg)$/m;

const posts = (...dates: string[]) => dates.map((date) => ({ date }));

test("every entry has the cover its frontmatter names", () => {
  const dir = join(root, "content/changelog");
  for (const file of readdirSync(dir)) {
    const [, path = "", slug] =
      imagePattern.exec(readFileSync(join(dir, file), "utf8")) ?? [];
    assert.equal(`${slug}.mdx`, file);
    assert.ok(existsSync(join(root, "public", path)), path);
  }
});

test("the ruler folds a long gap and keeps every post's day", () => {
  const list = posts("2026-10-15", "2026-10-13", "2026-06-11");
  const axis = buildAxis(list);
  assert.equal(axis.breaks.length, 1);
  assert.equal(axis.span, 13);
  assert.equal(axis.months.length, 2);
  for (const { date } of list) {
    assert.ok(axis.at.has(dayOf(date)), date);
  }
});

test("the curve maps posts to the axis and back", () => {
  const curve = buildCurve(
    posts("2026-12-23", "2026-12-23", "2026-12-07", "2026-10-15")
  );
  assert.equal(curve.along(0), 0);
  assert.equal(curve.along(3), 1);
  for (const t of [0, 0.5, 1.25, 3]) {
    assert.ok(Math.abs(curve.inverse(curve.along(t)) - t) < 1e-9);
  }
});

test("a single post still draws", () => {
  const curve = buildCurve(posts("2026-12-23"));
  assert.ok(Number.isFinite(curve.height(0)) && curve.top > 0);
  assert.equal(curve.inverse(0.5), 0);
});

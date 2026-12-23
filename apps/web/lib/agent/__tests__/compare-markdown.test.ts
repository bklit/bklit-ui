import assert from "node:assert/strict";
import test from "node:test";
import { compareHubTitle, compareLibraries } from "../../compare";
import { compareIndex } from "../../compare-index";
import {
  shadcnChartsFaq,
  shadcnChartsPage,
  shadcnChartsSources,
} from "../../shadcn-charts-compare";
import { compareMarkdown } from "../compare-markdown";

test("compare pages follow the index and fit search snippets", () => {
  assert.deepEqual(
    compareLibraries.map((library) => library.slug),
    compareIndex.map((library) => library.slug)
  );
  for (const title of [
    compareHubTitle,
    shadcnChartsPage.title,
    ...compareLibraries.map((l) => l.title),
  ]) {
    // `| Bklit UI` (11 chars) is appended by the root title template.
    assert.ok(title.length + 11 <= 62, `title too long: ${title}`);
  }
  for (const library of compareLibraries) {
    const { length } = library.description;
    assert.ok(length >= 120 && length <= 165, `${library.slug}: ${length}`);
    assert.ok(library.sources.length > 0, `${library.slug}: no sources`);
  }
});

test("compareMarkdown serves the hub and every comparison", () => {
  const hub = compareMarkdown("/compare");
  assert.ok(hub?.includes("## Feature matrix"));
  assert.ok(hub?.includes("React Native"));
  for (const library of compareLibraries) {
    assert.ok(hub?.includes(`(https://bklit.com/compare/${library.slug})`));
    const page = compareMarkdown(`/compare/${library.slug}/`);
    assert.ok(page?.startsWith(`# ${library.heading}`));
    assert.ok(page?.includes("## Sources"));
    assert.ok(page?.includes("## Measured"));
  }
  assert.equal(compareMarkdown("/compare/nope"), undefined);
  assert.equal(compareMarkdown("/docs"), undefined);
});

test("compareMarkdown serves the shadcn charts comparison", () => {
  assert.ok(
    compareMarkdown("/compare")?.includes(
      "(https://bklit.com/compare/shadcn-charts)"
    )
  );
  const page = compareMarkdown("/compare/shadcn-charts");
  assert.ok(page?.startsWith(`# ${shadcnChartsPage.heading}`));
  for (const source of shadcnChartsSources) {
    assert.ok(source.sources.length > 0, `${source.id}: no sources`);
    assert.ok(page?.includes(`**Choose ${source.name} when**`));
    for (const [key, fact] of Object.entries(source.facts)) {
      assert.ok(fact, `${source.id}: ${key} is empty`);
    }
  }
  for (const { question } of shadcnChartsFaq) {
    assert.ok(page?.includes(`### ${question}`));
  }
});

test("Bklit code samples import installed files, not the private package", () => {
  for (const { slug } of compareLibraries) {
    assert.ok(!compareMarkdown(`/compare/${slug}`)?.includes("@bklitui/ui"));
  }
});

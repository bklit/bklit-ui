import assert from "node:assert/strict";
import test from "node:test";
import registry from "../../public/r/registry.json";
import { parseCliAddReport } from "../cli-add-report";
import {
  classifyClient,
  registryItemKind,
  registryItemName,
} from "../registry-analytics";

test("reads item names from registry file paths only", () => {
  assert.equal(registryItemName("/r/area-chart.json"), "area-chart");
  assert.equal(registryItemName("/r/nested/area-chart.json"), null);
  assert.equal(registryItemName("/docs"), null);
});

test("tells shadcn from browsers, bots and other tools", () => {
  assert.equal(classifyClient("shadcn"), "shadcn");
  assert.equal(classifyClient("Mozilla/5.0 (Macintosh)"), "browser");
  assert.equal(
    classifyClient("Mozilla/5.0 (compatible; Googlebot/2.1)"),
    "bot"
  );
  assert.equal(classifyClient("node"), "other");
  assert.equal(classifyClient(""), "other");
});

test("every block and example in the registry gets the right kind", () => {
  for (const { name, type } of registry.items) {
    const kind = registryItemKind(name);
    assert.equal(kind === "block", type === "registry:block", name);
    assert.equal(kind === "example", type === "registry:example", name);
  }
  assert.equal(registryItemKind("sparkline"), "chart");
  assert.equal(registryItemKind("chart-tooltip"), "part");
});

test("keeps known items from a CLI report and rejects junk", () => {
  assert.deepEqual(
    parseCliAddReport({
      items: ["area-chart", "area-chart", "nope", 4],
      version: "0.2.0",
    }),
    { items: ["area-chart"], version: "0.2.0" }
  );
  assert.equal(parseCliAddReport({ items: ["nope"], version: "0.2.0" }), null);
  assert.equal(parseCliAddReport({ items: ["area-chart"] }), null);
  assert.equal(parseCliAddReport(null), null);
});

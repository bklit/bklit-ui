import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { describe, it } from "node:test";
import { validChartSlugs } from "@/chart-slugs";
import { generateStudioCode } from "../codegen";
import { toPublicChartImports } from "../public-chart-imports";
import { defaultStudioState } from "../studio-parsers";

describe("public chart imports", () => {
  it("generated map matches packages/ui/registry.json", () => {
    // scripts/run-tests.mjs runs from the package root.
    const script = join(process.cwd(), "scripts/generate-chart-import-map.mjs");
    const check = spawnSync(process.execPath, [script, "--check"], {
      encoding: "utf8",
    });
    assert.equal(check.status, 0, check.stderr);
  });

  it("splits a barrel import into one import per installed file", () => {
    assert.equal(
      toPublicChartImports(
        'import { LineChart, Line, Grid, XAxis, ChartTooltip } from "@bklitui/ui/charts";'
      ),
      [
        'import { LineChart, Line } from "@/components/charts/line-chart";',
        'import { Grid } from "@/components/charts/grid";',
        'import { XAxis } from "@/components/charts/x-axis";',
        'import { ChartTooltip } from "@/components/charts/tooltip";',
      ].join("\n")
    );
  });

  it("keeps type-only imports and barrel aliases", () => {
    assert.equal(
      toPublicChartImports(
        'import type { HeatmapColumn } from "@bklitui/ui/charts";'
      ),
      'import type { HeatmapColumn } from "@/components/charts/heatmap";'
    );
    assert.equal(
      toPublicChartImports(
        'import { LegendItemComponent, type ChartMarker } from "@bklitui/ui/charts";'
      ),
      [
        'import { LegendItem as LegendItemComponent } from "@/components/charts/legend";',
        'import { type ChartMarker } from "@/components/charts/markers";',
      ].join("\n")
    );
  });

  it("Studio code never imports @bklitui/ui", () => {
    const leaks = validChartSlugs.filter((slug) => {
      const { code, data = "" } = generateStudioCode(
        slug,
        defaultStudioState({ chart: slug })
      );
      return `${code}\n${data}`.includes("@bklitui/ui");
    });
    assert.deepEqual(leaks, []);
  });
});

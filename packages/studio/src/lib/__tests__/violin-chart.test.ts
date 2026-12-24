import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { generateStudioCode } from "../codegen";
import { studioChartDefaultState } from "../studio-chart-defaults";
import { isStudioComponentVisible } from "../studio-component-visibility";
import type { StudioUrlState } from "../studio-parsers";
import { expandStudioParamUpdate } from "../studio-visibility-sync";
import {
  printViolinChart,
  printViolinData,
  printViolinRows,
  type ViolinLayout,
  violinChartSpec,
} from "../violin-chart-spec";
import { VIOLIN_DATASETS } from "../violin-datasets";

const defaults = studioChartDefaultState("violin-chart");
const pick = (
  prev: StudioUrlState,
  update: Partial<StudioUrlState>
): StudioUrlState => ({ ...prev, ...expandStudioParamUpdate(prev, update) });

/** Runs a printed `const name = …;` and returns its value. */
function run(code: string, name: string): unknown {
  return new Function(`${code}\nreturn ${name};`)();
}

describe("violin chart demo", () => {
  it("prints the rows it draws", () => {
    for (const { id } of VIOLIN_DATASETS) {
      const spec = violinChartSpec({ violinDataset: id });
      assert.deepEqual(run(printViolinRows(spec), "rows"), spec.rows);
    }
  });

  it("prints the density options it uses", () => {
    const spec = violinChartSpec({ violinCut: 0, violinScale: "area" });
    const printed = new Function(
      "violinData",
      "rows",
      `${printViolinData(spec)}\nreturn data;`
    )((_rows: unknown, options: unknown) => options, []);
    assert.equal(printed.cut, 0);
    assert.equal(printed.scale, "area");
    assert.deepEqual(printed.bounds, spec.dataOptions.bounds);
  });

  it("draws one violin per series in two-series layouts", () => {
    const count = (violinLayout: ViolinLayout) =>
      violinChartSpec({ violinLayout }).layers.filter(
        ({ name }) => name === "Violin"
      ).length;
    assert.equal(count("full"), 1);
    assert.equal(count("split"), 2);
    assert.equal(count("grouped"), 2);
  });

  it("leaves defaults out of the code", () => {
    const code = printViolinChart(violinChartSpec({}));
    assert.ok(code.includes("<ViolinBox"));
    assert.ok(!code.includes("fillOpacity"));
    assert.ok(!code.includes("undefined"));
  });

  it("keeps the crosshair opt-in, and makes room for its pill", () => {
    for (const orientation of ["vertical", "horizontal"] as const) {
      const off = violinChartSpec({ orientation });
      const on = violinChartSpec({ orientation, violinCrosshair: true });
      assert.ok(!printViolinChart(off).includes("showCrosshair"));
      assert.ok(printViolinChart(on).includes("showCrosshair"));
      assert.notDeepEqual(on.chart.margin, off.chart.margin);
    }
    const box = { violinCrosshair: true, violinForm: "box" } as const;
    assert.ok(
      !printViolinChart(violinChartSpec(box)).includes("showCrosshair")
    );
  });
});

describe("violin chart in Studio", () => {
  it("shows the y axis and the box, and keeps the points opt-in", () => {
    const { code } = generateStudioCode("violin-chart", defaults);
    assert.ok(code.includes("<YAxis"));
    assert.ok(code.includes("<ViolinBox"));
    assert.ok(!code.includes("<ViolinPoints"));
  });

  it("brings the marks that suit a layout", () => {
    const raincloud = pick(defaults, { violinLayout: "raincloud" });
    assert.ok(isStudioComponentVisible(raincloud, "violin.violin-points"));
    const split = pick(raincloud, { violinLayout: "split" });
    assert.ok(!isStudioComponentVisible(split, "violin.violin-points"));
    assert.ok(!isStudioComponentVisible(split, "violin.box"));
    assert.equal(split.violinQuartiles, true);
  });

  it("turns the grid with the chart", () => {
    const side = pick(defaults, { barOrientation: "horizontal" });
    const { code } = generateStudioCode("violin-chart", side);
    assert.ok(code.includes("<Grid horizontal={false} vertical />"));
    assert.ok(code.includes("<BarYAxis"));
  });
});

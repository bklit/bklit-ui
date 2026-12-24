import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { generateStudioCode } from "../codegen";
import { studioChartDefaultState } from "../studio-chart-defaults";
import { treemapStudioLegendItems } from "../treemap-studio";

const PADDING_RE = /groupPadding=\{(\d+)\}/;
const CONTOURS_RE = /<TreemapContours \/>/;

const state = {
  ...studioChartDefaultState("treemap-chart"),
  treemapLayout: "bubbles" as const,
};

describe("treemap in Studio", () => {
  it("keeps every group's colour when another group is hidden", () => {
    const all = treemapStudioLegendItems(state);
    const without = treemapStudioLegendItems({
      ...state,
      hiddenComponents: "treemap.group.1",
    });
    const hidden = all.find(({ label }) => label === "Sales");
    assert.ok(hidden);
    assert.deepEqual(
      without.map(({ label, color }) => [label, color]),
      all
        .filter((item) => item !== hidden)
        .map(({ label, color }) => [label, color])
    );
  });

  it("leaves a prop out of the code only when the chart would do the same", () => {
    const code = (padding: number) =>
      generateStudioCode("treemap-chart", {
        ...state,
        treemapBubblePadding: padding,
      }).code;
    assert.equal(PADDING_RE.exec(code(8)), null);
    assert.equal(PADDING_RE.exec(code(0))?.[1], "0");
  });

  it("draws contours only once their layer is switched on", () => {
    const code = (hiddenComponents: string) =>
      generateStudioCode("treemap-chart", { ...state, hiddenComponents }).code;
    assert.doesNotMatch(code(""), CONTOURS_RE);
    assert.match(code("+treemap.contours"), CONTOURS_RE);
  });
});

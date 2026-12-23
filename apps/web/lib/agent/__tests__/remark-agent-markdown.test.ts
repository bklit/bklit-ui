import assert from "node:assert/strict";
import test from "node:test";
import remarkGfm from "remark-gfm";
import remarkMdx from "remark-mdx";
import remarkParse from "remark-parse";
import { unified } from "unified";
import {
  AGENT_MARKDOWN_EXPORT,
  remarkAgentMarkdown,
} from "../remark-agent-markdown";

function convert(mdx: string): string {
  const processor = unified()
    .use(remarkParse)
    .use(remarkMdx)
    .use(remarkGfm)
    .use(remarkAgentMarkdown, { siteUrl: "https://bklit.com" });
  const file = { data: {} as Record<string, unknown>, value: mdx };
  processor.runSync(processor.parse(mdx), file as any);
  return String(file.data[AGENT_MARKDOWN_EXPORT]);
}

const PAGE = `import { AreaChartDemo } from "@/components/docs/demo";

export const chartData = [{ value: 1 }];

<ComponentPreview controls={<AreaChartCustomize />} registryName="area-chart">
  <AreaChartCustomizePreview />
</ComponentPreview>

See the [gallery](/charts/area-chart) or [GitHub](https://github.com/bklit/bklit-ui).

## Installation

<InstallationTabs name="area-chart" dependencies={["d3-shape", "motion"]} />

<ComponentShowcase
  code={\`<AreaChart data={data}>
  <Area dataKey="revenue" />
</AreaChart>\`}
>
  <AreaChartDemo />
</ComponentShowcase>

<Callout type="warn" title="Beta">
  The API may **change**.
</Callout>

<div className="not-prose">
  <h3 className="m-0">Edit in Studio</h3>
  <OpenInStudioButton href={studioChartHref("line-chart")} slug="line-chart" />
</div>

<ComponentsList section="utility" />

| Prop | Type |
|------|------|
| \`data\` | \`T[]\` |
`;

test("MDX components become agent-readable Markdown", () => {
  const md = convert(PAGE);

  // ESM, live previews and demos are dropped.
  assert.ok(!md.includes("import {"));
  assert.ok(!md.includes("chartData"));
  assert.ok(!md.includes("ComponentPreview"));
  assert.ok(!md.includes("AreaChartDemo"));

  // Install widget → both CLI commands + manual deps, registry link absolute.
  assert.ok(
    md.includes("```bash\nnpx shadcn@latest add @bklit/area-chart\n```")
  );
  assert.ok(md.includes("```bash\nnpx @bklit/add area-chart\n```"));
  assert.ok(md.includes("`npm install d3-shape motion`"));
  assert.ok(md.includes("(https://bklit.com/r/area-chart.json)"));

  // Showcase code is kept as a fenced block.
  assert.ok(
    md.includes(
      '```tsx\n<AreaChart data={data}>\n  <Area dataKey="revenue" />\n</AreaChart>\n```'
    )
  );

  // Callout → blockquote with its title; HTML heading → Markdown heading.
  assert.ok(md.includes("> **Beta**\n>\n> The API may **change**."));
  assert.ok(md.includes("### Edit in Studio"));
  assert.ok(
    md.includes("[Open in Studio](https://bklit.com/studio?chart=line-chart)")
  );

  // Root-relative links become absolute; external links stay put.
  assert.ok(md.includes("[gallery](https://bklit.com/charts/area-chart)"));
  assert.ok(md.includes("[GitHub](https://github.com/bklit/bklit-ui)"));

  // App-data widgets leave tokens for the docs Markdown builder.
  assert.ok(md.includes("<!-- bklit:components-list:utility -->"));

  // Compact GFM tables.
  assert.ok(md.includes("| `data` | `T[]` |"));
});

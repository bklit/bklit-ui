import { formatReferenceDate, REFERENCE_RUN } from "../benchmark-reference";
import {
  bklitLineChartCode,
  COMPARE_CHECKED_ON,
  type CompareLibrary,
  compareHubFaq,
  compareHubTitle,
  compareLibraries,
  getCompareLibrary,
  leavingRecharts,
  whyBklit,
} from "../compare";
import { getCompareReference } from "../compare-benchmarks";
import {
  compareMatrix,
  compareMatrixCellText,
  compareMatrixColumns,
  compareMatrixFootnotes,
} from "../compare-matrix";
import {
  SHADCN_CHARTS_CHECKED_ON,
  SHADCN_CHARTS_PATH,
  shadcnChartsFaq,
  shadcnChartsMethod,
  shadcnChartsPage,
  shadcnChartsSources,
  shadcnChartsTables,
} from "../shadcn-charts-compare";
import { SITE_URL } from "../site-url";

/**
 * Markdown versions of `/compare` and the pages under it, served by the
 * middleware for `Accept: text/markdown`. Built from the same data as the
 * HTML pages, so the two never drift.
 */

/** The reference-run result for one library, as plain sentences. */
function measuredMarkdown(library: CompareLibrary): string {
  const summary = getCompareReference(library.slug);
  if (!summary) {
    return `${library.name} isn't in the benchmark: its charts are built on Recharts, so the Recharts comparison has the closest numbers (${SITE_URL}/compare/recharts).`;
  }
  const sentences = [
    ...summary.comparisons.map((comparison) => comparison.sentence),
    summary.bundle?.sentence,
  ].filter(Boolean);
  return `Reference run of ${formatReferenceDate(summary.date)} (median of ${REFERENCE_RUN.config.iterations} runs, ${summary.name} ${summary.version}):

${sentences.map((sentence) => `- ${sentence}`).join("\n")}

Run it in your own browser: ${SITE_URL}/benchmarks`;
}

const TRAILING_SLASHES = /\/+$/;
const COMPARE_PATH = /^\/compare\/([^/]+)$/;
const SITE_LINK = /\]\((\/[^)\s]*)\)/g;
const TABLE_PIPE = /\|/g;
const NEWLINE = /\n/g;

/** Site-relative inline-markdown links become absolute for agents. */
function absolutize(source: string): string {
  return source.replace(SITE_LINK, `](${SITE_URL}$1)`);
}

function tableCell(value: string): string {
  return value.replace(TABLE_PIPE, "\\|").replace(NEWLINE, " ");
}

function faqMarkdown(items: { question: string; answer: string }[]): string {
  return items
    .map((item) => `### ${item.question}\n\n${absolutize(item.answer)}`)
    .join("\n\n");
}

function otherComparisons(current?: string): string {
  return compareLibraries
    .filter((library) => library.slug !== current)
    .map(
      (library) => `- [${library.heading}](${SITE_URL}/compare/${library.slug})`
    )
    .join("\n");
}

export function compareHubMarkdown(): string {
  const footnotes = compareMatrixFootnotes();
  const header = `| Feature | ${compareMatrixColumns.map((c) => c.name).join(" | ")} |`;
  const divider = `|${" --- |".repeat(compareMatrixColumns.length + 1)}`;
  const rows = compareMatrix.map((row) => {
    const cells = compareMatrixColumns.map((column) => {
      const cell = row.cells[column.id];
      const note = cell.note ? ` [${footnotes.indexOf(cell.note) + 1}]` : "";
      return tableCell(`${compareMatrixCellText(cell) || "-"}${note}`);
    });
    return `| ${row.feature} | ${cells.join(" | ")} |`;
  });

  return `# ${compareHubTitle}

How Bklit UI compares with other chart libraries you can use in React. Every claim about another library is checked against its own docs (last checked ${COMPARE_CHECKED_ON}); the only performance numbers come from the open benchmark at ${SITE_URL}/benchmarks.

## Why Bklit UI

${whyBklit.map((item) => `- **${item.title}.** ${absolutize(item.body)}`).join("\n")}

## Feature matrix

${header}
${divider}
${rows.join("\n")}

${footnotes.map((note, index) => `${index + 1}. ${note}`).join("\n")}

## Leaving Recharts? Pick by need

${leavingRecharts.map((item) => `- **${item.need}:** ${absolutize(item.pick)}`).join("\n")}

## shadcn charts

- [${shadcnChartsPage.heading}](${SITE_URL}${SHADCN_CHARTS_PATH}): ${shadcnChartsPage.description}

## One-on-one comparisons

${compareLibraries
  .map(
    (library) =>
      `- [${library.heading}](${SITE_URL}/compare/${library.slug}): ${library.description}`
  )
  .join("\n")}

## Questions

${faqMarkdown(compareHubFaq)}
`;
}

function libraryMarkdown(library: CompareLibrary): string {
  const rows = library.rows
    .map(
      (row) =>
        `| ${tableCell(row.feature)} | ${tableCell(row.bklit)} | ${tableCell(row.other)} |`
    )
    .join("\n");

  return `# ${library.heading}

> ${library.intro}

## At a glance

| Feature | Bklit UI | ${library.name} |
| --- | --- | --- |
${rows}

Facts about ${library.name} were checked against its own docs on ${COMPARE_CHECKED_ON}.

## Measured

${measuredMarkdown(library)}

## Which should you choose?

### Choose Bklit UI if

${library.chooseBklit.map((item) => `- ${item}`).join("\n")}

### Choose ${library.name} if

${library.chooseOther.map((item) => `- ${item}`).join("\n")}

## The same chart in both

\`\`\`tsx
// Bklit UI
${bklitLineChartCode}
\`\`\`

\`\`\`tsx
// ${library.otherCode.label}
${library.otherCode.code}
\`\`\`

## Questions

${faqMarkdown(library.faq)}
${
  library.related.length > 0
    ? `\n## Moving from ${library.name}\n\n${library.related
        .map((link) => `- [${link.label}](${SITE_URL}${link.href})`)
        .join("\n")}\n`
    : ""
}
## Also compare

- [All libraries side by side](${SITE_URL}/compare)
${otherComparisons(library.slug)}

## Sources

${library.sources.map((source) => `- [${source.label}](${source.href})`).join("\n")}
`;
}

function shadcnChartsMarkdown(): string {
  const tables = shadcnChartsTables.map((table) => {
    const rows = shadcnChartsSources.map(
      (source) =>
        `| ${source.name} | ${table.columns.map((column) => tableCell(source.facts[column.key])).join(" | ")} |`
    );
    return `### ${table.title}

| Source | ${table.columns.map((column) => column.label).join(" | ")} |
|${" --- |".repeat(table.columns.length + 1)}
${rows.join("\n")}`;
  });

  return `# ${shadcnChartsPage.heading}

> ${shadcnChartsPage.answer}

${shadcnChartsPage.disclosure} Checked on ${SHADCN_CHARTS_CHECKED_ON}.

## Side by side

${tables.join("\n\n")}

${shadcnChartsMethod.map((note) => `- ${note}`).join("\n")}

## Which should you choose?

${shadcnChartsSources.map((source) => `- **Choose ${source.name} when** ${absolutize(source.chooseWhen)}`).join("\n")}

## Questions

${faqMarkdown(shadcnChartsFaq)}

## Also compare

- [All libraries side by side](${SITE_URL}/compare)
${otherComparisons()}

## Sources

${shadcnChartsSources
  .flatMap((source) => source.sources)
  .map((link) => `- [${link.label}](${link.href})`)
  .join("\n")}
`;
}

/**
 * Markdown for a `/compare` path, or `undefined` when the path isn't a
 * comparison page.
 */
export function compareMarkdown(pathname: string): string | undefined {
  const path = pathname.replace(TRAILING_SLASHES, "");
  if (path === "/compare") {
    return compareHubMarkdown();
  }
  if (path === SHADCN_CHARTS_PATH) {
    return shadcnChartsMarkdown();
  }
  const match = COMPARE_PATH.exec(path);
  const library = match?.[1] ? getCompareLibrary(match[1]) : undefined;
  return library ? libraryMarkdown(library) : undefined;
}

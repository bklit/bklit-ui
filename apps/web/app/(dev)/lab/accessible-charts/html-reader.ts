function textOf(node: Element) {
  return (node.textContent ?? "").replace(/\s+/g, " ").trim();
}

function tableToMarkdown(table: HTMLTableElement) {
  const lines = [...table.rows].map(
    (row) => `| ${[...row.cells].map(textOf).join(" | ")} |`
  );
  const columnCount = table.rows[0]?.cells.length ?? 0;
  lines.splice(1, 0, `|${" --- |".repeat(columnCount)}`);
  return lines.join("\n");
}

/**
 * Fetches this page again and reads one chart from the raw response, the way a
 * crawler or an agent without JavaScript would.
 */
export async function readServerHtml(caseId: string, isOff: boolean) {
  const response = await fetch(isOff ? "?mode=off" : "?");
  if (!response.ok) {
    throw new Error(`The page returned ${response.status}`);
  }
  const page = new DOMParser().parseFromString(
    await response.text(),
    "text/html"
  );
  const chart = page.querySelector(`[data-case-chart="${caseId}"]`);
  if (!chart) {
    return "";
  }
  const table = chart.querySelector("table");
  if (!table) {
    return textOf(chart);
  }
  const summary = chart.querySelector('[data-slot="chart-description"] > p');
  return [table.caption, summary]
    .flatMap((node) => (node ? [textOf(node)] : []))
    .concat(tableToMarkdown(table))
    .join("\n\n");
}

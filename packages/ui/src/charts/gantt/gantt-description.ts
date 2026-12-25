import {
  type ChartDescription,
  type ChartText,
  describeRows,
  NO_DATA,
  percentFmt,
  plural,
} from "../chart-description";
import type { GanttRow } from "./gantt-rows";

/** Every drawn bar, in reading order. A row can hold several. */
export function ganttSpans(rows: readonly GanttRow[]) {
  return rows.flatMap((row, rowIndex) =>
    row.segments.map((segment, segmentIndex) => ({
      row: rowIndex,
      segment: segmentIndex,
      name: row.name,
      kind: segment.kind,
      start: segment.start,
      /** `null` = still running. */
      end: segment.end,
      progress: segment.progress ?? row.progress,
      after: row.dependencies.map(({ id }) => id),
    }))
  );
}

export function describeSchedule(
  rows: readonly GanttRow[],
  kindLabels: Record<string, string | undefined>,
  { maxRows, rowLabel = "Task", timeZone }: ChartText
): ChartDescription {
  const names = new Map(rows.map(({ id, name }) => [id, name]));
  const spans = ganttSpans(rows).map((span) => ({
    ...span,
    kind: span.kind && (kindLabels[span.kind] ?? span.kind),
    after: span.after.map((id) => names.get(id) ?? id),
  }));
  const day = new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone,
  });
  const hasKind = spans.some(({ kind }) => kind);
  const hasProgress = spans.some(({ progress }) => progress !== undefined);
  const hasAfter = spans.some(({ after }) => after.length > 0);
  const starts = spans.map(({ start }) => start.getTime());
  const ends = spans.flatMap(({ end }) => (end ? [end.getTime()] : []));
  const running = spans.filter(({ end }) => !end).length;
  const rowCount = new Set(spans.map(({ name }) => name)).size;
  const sentences =
    spans.length === 0
      ? ["Gantt chart with no data."]
      : [
          `Gantt chart of ${plural(rowCount, "row")}, starting ${day.format(new Date(Math.min(...starts)))}${ends.length > 0 ? `, last end date ${day.format(new Date(Math.max(...ends)))}` : ""}.`,
        ];
  if (running > 0) {
    sentences.push(`${running} with no end date.`);
  }
  return describeRows({
    title: "Gantt chart",
    rowLabel,
    columns: [
      ...(hasKind ? [{ key: "kind", label: "Status" }] : []),
      { key: "start", label: "Start" },
      { key: "end", label: "End" },
      ...(hasProgress ? [{ key: "progress", label: "Done" }] : []),
      ...(hasAfter ? [{ key: "after", label: "Waits for" }] : []),
    ],
    rows: spans.map((span) => ({
      header: span.name,
      cells: [
        ...(hasKind ? [span.kind ?? "None"] : []),
        day.format(span.start),
        span.end ? day.format(span.end) : "No end date",
        ...(hasProgress
          ? [
              span.progress === undefined
                ? NO_DATA
                : percentFmt.format(span.progress),
            ]
          : []),
        ...(hasAfter ? [span.after.join(", ") || "Nothing"] : []),
      ],
    })),
    summary: sentences.join(" "),
    noun: "bars",
    maxRows,
  });
}

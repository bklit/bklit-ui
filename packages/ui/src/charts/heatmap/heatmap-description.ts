import {
  type ChartDescription,
  type ChartText,
  most,
  plural,
} from "../chart-description";

interface CalendarDay {
  date: Date;
  count: number;
}

const WEEKDAY = { weekday: "short" } as const;
const DAY = { day: "numeric", month: "short", year: "numeric" } as const;

/** One row per week and one column per weekday, as the calendar is drawn. */
export function describeCalendar(
  weeks: readonly (readonly CalendarDay[])[],
  text: ChartText
): ChartDescription {
  const { formatValue, timeZone, valueLabel = "Count" } = text;
  const weekday = new Intl.DateTimeFormat("en-US", { ...WEEKDAY, timeZone });
  const day = new Intl.DateTimeFormat("en-US", { ...DAY, timeZone });
  const fullDay = new Intl.DateTimeFormat("en-US", {
    ...WEEKDAY,
    ...DAY,
    timeZone,
  });
  const days = weeks.flat();
  const first = days[0];
  const last = days.at(-1);
  const busiest = most(days, ({ count }) => count);
  const total = days.reduce((sum, { count }) => sum + count, 0);
  const quiet = days.filter(({ count }) => count === 0).length;
  const noun = valueLabel.toLowerCase();
  const isWeekly = (weeks[0]?.length ?? 7) === 7;
  return {
    title: `Calendar heatmap of ${noun}`,
    rowLabel: text.rowLabel ?? (isWeekly ? "Week of" : "Starting"),
    columns: (weeks[0] ?? []).map(({ date }, index) => ({
      key: String(index),
      label: isWeekly ? weekday.format(date) : String(index + 1),
    })),
    rows: weeks.map((week, index) => ({
      index,
      header: week[0] ? day.format(week[0].date) : "",
      cells: week.map(({ count }) => formatValue(count)),
    })),
    note: null,
    summary:
      first && last && busiest
        ? `Calendar heatmap of ${noun} by day, ${day.format(first.date)} to ${day.format(last.date)}, ${formatValue(total)} in total. Busiest day, ${fullDay.format(busiest.date)}: ${formatValue(busiest.count)}. ${plural(quiet, "day")} with none.`
        : "Calendar heatmap with no data.",
    pointCount: days.length,
    describePoint: (index) => {
      const bin = days[index];
      return bin
        ? `${fullDay.format(bin.date)}: ${valueLabel} ${formatValue(bin.count)}`
        : "";
    },
  };
}

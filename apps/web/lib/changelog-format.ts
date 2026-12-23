/**
 * Changelog date labels and page links, safe to import from the client. Entry dates are `YYYY-MM-DD` strings formatted in
 * UTC so server and client render the same text (no hydration drift).
 */
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

function parts(date: string) {
  const [year = 0, month = 1, day = 1] = date.split("-").map(Number);
  return { year, month: MONTHS[month - 1], day };
}

/** `October 22, 2026` */
export function formatChangelogDate(date: string): string {
  const { year, month, day } = parts(date);
  return `${month} ${day}, ${year}`;
}

/** `Oct 22, 2026` */
export function formatChangelogDateShort(date: string): string {
  return `${formatChangelogDay(date)}, ${parts(date).year}`;
}

/** `Oct 22` */
export function formatChangelogDay(date: string): string {
  const { month = "", day } = parts(date);
  return `${month.slice(0, 3)} ${day}`;
}

/** Entries per paginated changelog page. */
export const CHANGELOG_PAGE_SIZE = 20;

export function changelogPageHref(page: number): string {
  return page <= 1 ? "/changelog" : `/changelog/page/${page}`;
}

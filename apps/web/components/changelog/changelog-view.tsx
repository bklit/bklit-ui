import { ChangelogFeed } from "@/components/changelog/changelog-feed";
import { ChangelogSummary } from "@/components/changelog/changelog-summary";
import {
  CHANGELOG_PAGE_SIZE,
  changelogPageHref,
  getChangelogEntries,
  getChangelogPage,
  getChangelogPageCount,
} from "@/lib/changelog";

/**
 * Server wrapper: renders one page of post summaries (all in the HTML, for
 * crawlers) plus a lightweight index of every entry for search. Each summary
 * links to the full post at `/changelog/[slug]`.
 */
export function ChangelogView({ page }: { page: number }) {
  const pageCount = getChangelogPageCount();
  const items = getChangelogPage(page).map((entry) => ({
    slug: entry.slug,
    url: entry.url,
    date: entry.date,
    summary: <ChangelogSummary entry={entry} />,
  }));
  const searchIndex = getChangelogEntries().map((entry) => ({
    slug: entry.slug,
    url: entry.url,
    title: entry.title,
    description: entry.description,
    date: entry.date,
    searchText: entry.searchText,
  }));

  return (
    <main className="flex flex-1 flex-col">
      <ChangelogFeed
        items={items}
        pagination={{
          offset: (page - 1) * CHANGELOG_PAGE_SIZE,
          page,
          pageCount,
          newerHref: page > 1 ? changelogPageHref(page - 1) : undefined,
          olderHref: page < pageCount ? changelogPageHref(page + 1) : undefined,
        }}
        searchIndex={searchIndex}
      />
    </main>
  );
}

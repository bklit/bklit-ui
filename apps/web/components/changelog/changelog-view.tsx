import { ChangelogIndex } from "@/components/changelog/changelog-index";
import { getChangelogEntries, toChangelogPost } from "@/lib/changelog";

/**
 * Server wrapper: hands every post's plain data to the client index, which
 * renders the page's cards into the HTML and searches the rest.
 */
export function ChangelogView() {
  const posts = getChangelogEntries().map((entry) => ({
    ...toChangelogPost(entry),
    searchText: entry.searchText,
  }));
  return <ChangelogIndex posts={posts} />;
}

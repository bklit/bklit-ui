import { chartLabels } from "@bklitui/studio";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { validChartSlugs } from "@/components/charts/chart-slugs";
import { getChangelogEntries } from "@/lib/changelog";
import { compareLibraries } from "@/lib/compare";
import { source } from "@/lib/source";
import { OgReviewClient, type ReviewGroup } from "./og-review-client";

/**
 * Lab: every public route (Studio excluded) with the og:image it actually
 * advertises, read from the route's own HTML, plus a per-route "looks good"
 * check kept in localStorage. 404 on production.
 */
export const metadata: Metadata = {
  title: "OG review",
  robots: { index: false, follow: false },
};

function groups(): ReviewGroup[] {
  const docs = source
    .getPages()
    .map((page) => ({ path: page.url, label: page.data.title ?? page.url }))
    .sort((a, b) => a.path.localeCompare(b.path));
  return [
    {
      title: "Site",
      routes: [
        { path: "/", label: "Home" },
        { path: "/charts", label: "Charts" },
        { path: "/blocks", label: "Blocks" },
        { path: "/recipes", label: "Recipes" },
        { path: "/showcase", label: "Showcase" },
        { path: "/benchmarks", label: "Benchmarks" },
        { path: "/compare", label: "Compare" },
        { path: "/changelog", label: "Changelog" },
      ],
    },
    {
      title: "Charts",
      routes: validChartSlugs.map((slug) => ({
        path: `/charts/${slug}`,
        label: chartLabels[slug],
      })),
    },
    {
      title: "Docs components",
      routes: docs.filter((d) => d.path.startsWith("/docs/components/")),
    },
    {
      title: "Docs utility",
      routes: docs.filter((d) => d.path.startsWith("/docs/utility/")),
    },
    {
      title: "Docs (other)",
      routes: docs.filter(
        (d) =>
          !(
            d.path.startsWith("/docs/components/") ||
            d.path.startsWith("/docs/utility/")
          )
      ),
    },
    {
      title: "Compare",
      routes: compareLibraries.map((library) => ({
        path: `/compare/${library.slug}`,
        label: library.name,
      })),
    },
    {
      title: "Changelog",
      routes: getChangelogEntries().map((entry) => ({
        path: entry.url,
        label: entry.title,
      })),
    },
  ];
}

export default function OgReviewPage() {
  if (process.env.VERCEL_ENV === "production") {
    notFound();
  }
  return (
    <main className="mx-auto flex w-full max-w-[1600px] flex-col gap-8 px-6 py-8">
      <OgReviewClient groups={groups()} />
    </main>
  );
}

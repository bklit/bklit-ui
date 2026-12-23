import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { parseConfig, type SearchParams } from "./lab-config";
import { TreemapLabClient } from "./treemap-lab-client";

/**
 * Lab: treemaps. Three layouts of one hierarchy (squared, convex, contour)
 * with areas proportional to value, and a morph between them. The layout maths
 * in `layout/` has no dependencies, ready to move into packages/ui. Settings
 * live in the query. 404 on production.
 */
export const metadata: Metadata = {
  title: "Treemap lab",
  robots: { index: false, follow: false },
};

export default async function TreemapLabPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  if (process.env.VERCEL_ENV === "production") {
    notFound();
  }
  return (
    <main className="mx-auto flex w-full max-w-[1600px] flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8">
      <TreemapLabClient initialConfig={parseConfig(await searchParams)} />
    </main>
  );
}

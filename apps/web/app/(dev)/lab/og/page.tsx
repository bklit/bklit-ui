import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getChangelogEntries } from "@/lib/changelog";
import { toOgChangelogEntry } from "@/lib/changelog-og";
import { OgLabClient } from "./og-lab-client";

/**
 * Lab: the "product shot" OG style (tilted, twisted plane of the route's real
 * chart, tilt-shift focus, grain) for every card kind: charts & docs,
 * changelog, home and the site default. Saved configs land in `_saved/` and
 * each kind's pick in `components/og/og-shot.*.json`
 * (`og-shot-presets.ts`). 404 on production.
 */
export const metadata: Metadata = {
  title: "OG lab",
  robots: { index: false, follow: false },
};

export default function OgLabPage() {
  if (process.env.VERCEL_ENV === "production") {
    notFound();
  }
  return (
    <main className="mx-auto flex w-full max-w-[1600px] flex-col gap-6 px-6 py-8">
      <OgLabClient changelog={getChangelogEntries().map(toOgChangelogEntry)} />
    </main>
  );
}

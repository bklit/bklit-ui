import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AnatomyLabClient } from "./anatomy-lab-client";

/**
 * Lab: tune the docs tooltip anatomy (real chart, dimming, annotations).
 * Saved configs land in `_saved/` and the docs pick in
 * `components/docs/anatomy/tooltip-anatomy.config.json`. 404 on production.
 */
export const metadata: Metadata = {
  title: "Anatomy lab",
  robots: { index: false, follow: false },
};

export default function AnatomyLabPage() {
  if (process.env.VERCEL_ENV === "production") {
    notFound();
  }
  return (
    <main className="mx-auto flex w-full max-w-[1500px] flex-col gap-10 px-6 py-8">
      <AnatomyLabClient />
    </main>
  );
}

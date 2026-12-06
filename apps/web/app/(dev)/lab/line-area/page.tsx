import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LineAreaLabClient } from "./line-area-lab-client";

/**
 * Temporary lab for the Recharts-audit Line / Area gaps: whole-line
 * `strokeDasharray`, `connectNulls={false}` gaps, and stacked / percent areas.
 *
 * Same visibility as `/lab/regression`: local + Vercel previews, 404 on prod.
 */
export const metadata: Metadata = {
  title: "Line + area lab",
  robots: { index: false, follow: false },
};

export default function LineAreaLabPage() {
  if (process.env.VERCEL_ENV === "production") {
    notFound();
  }

  return (
    <main className="mx-auto flex w-full max-w-[1400px] flex-col gap-10 px-6 py-8">
      <LineAreaLabClient />
    </main>
  );
}

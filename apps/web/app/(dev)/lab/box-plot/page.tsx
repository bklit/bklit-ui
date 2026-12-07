import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BoxPlotLabClient } from "./box-plot-lab-client";

/**
 * Temporary lab for box plots and error bars (Recharts audit). Delete before
 * release. Same visibility as `/lab/regression`: 404 on production.
 */
export const metadata: Metadata = {
  title: "Box plot lab",
  robots: { index: false, follow: false },
};

export default function BoxPlotLabPage() {
  if (process.env.VERCEL_ENV === "production") {
    notFound();
  }
  return (
    <main className="mx-auto flex w-full max-w-[1400px] flex-col gap-10 px-6 py-8">
      <BoxPlotLabClient />
    </main>
  );
}

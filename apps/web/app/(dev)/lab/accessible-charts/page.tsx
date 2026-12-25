import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AccessibleChartsLab } from "./accessible-charts-lab";

/**
 * Lab: charts that carry their data as text. Every chart root
 * with its `accessibility` prop on, next to what a screen reader and an agent
 * get from it. `?mode=off` turns the prop off. 404 on production.
 */
export const metadata: Metadata = {
  title: "Accessible charts lab",
  robots: { index: false, follow: false },
};

export default async function AccessibleChartsLabPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string }>;
}) {
  if (process.env.VERCEL_ENV === "production") {
    notFound();
  }
  const { mode } = await searchParams;
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-8 sm:px-6">
      <AccessibleChartsLab isOff={mode === "off"} />
    </main>
  );
}

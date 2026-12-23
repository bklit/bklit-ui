import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { settingsFromParams } from "./lab-config";
import { ViolinLabClient } from "./violin-lab-client";

/**
 * Lab: violin plots as an extension of box plots. `density.ts` (`violinData`)
 * and `violin.tsx` (`Violin`, `ViolinBox`, `ViolinPoints`) are what to harvest
 * into packages/ui. Every setting lives in the URL. 404 on production.
 */
export const metadata: Metadata = {
  title: "Violin lab",
  robots: { index: false, follow: false },
};

export default async function ViolinLabPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (process.env.VERCEL_ENV === "production") {
    notFound();
  }
  return (
    <main className="mx-auto flex w-full max-w-[1600px] flex-col gap-10 px-4 py-6 sm:px-6 sm:py-8">
      <ViolinLabClient initial={settingsFromParams(await searchParams)} />
    </main>
  );
}

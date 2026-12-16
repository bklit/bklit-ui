import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ScatterEntranceLabClient } from "./scatter-entrance-lab-client";

/**
 * Lab: scatter entrance animations — types (fade, pop, rise, grow, ripple,
 * twinkle) × order, stagger, timing and easing knobs, across a range of
 * scatter datasets. Saved configs land in `_saved/`; "Set as defaults"
 * writes `presets.json` (per-type defaults to harvest into packages/ui).
 * 404 on production.
 */
export const metadata: Metadata = {
  title: "Scatter entrance lab",
  robots: { index: false, follow: false },
};

export default function ScatterEntranceLabPage() {
  if (process.env.VERCEL_ENV === "production") {
    notFound();
  }
  return (
    <main className="mx-auto flex w-full max-w-[1600px] flex-col gap-6 px-6 py-8">
      <ScatterEntranceLabClient />
    </main>
  );
}

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DitherAreaLabClient } from "./dither-area-lab-client";

/**
 * Lab: dithered area charts across curves, data shapes and stacking. "Solid
 * ink" sets the dither's gamma to 0 so every cell should be inked: any hole
 * left inside an area is a place the dither fails to cover. 404 on production.
 */
export const metadata: Metadata = {
  title: "Dither area lab",
  robots: { index: false, follow: false },
};

export default function DitherAreaLabPage() {
  if (process.env.VERCEL_ENV === "production") {
    notFound();
  }
  return (
    <main className="mx-auto flex w-full max-w-[1600px] flex-col gap-10 px-6 py-8">
      <Suspense>
        <DitherAreaLabClient />
      </Suspense>
    </main>
  );
}

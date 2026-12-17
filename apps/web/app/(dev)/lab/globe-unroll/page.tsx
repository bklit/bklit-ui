import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { GlobeUnrollLabClient } from "./globe-unroll-lab-client";

/**
 * Lab: globe ↔ flat choropleth toggle. Morphs an orthographic globe into a
 * flat projection (Natural Earth, Equal Earth, equirectangular, Mercator)
 * through a per-frame custom d3 raw projection. 404 on production.
 */
export const metadata: Metadata = {
  title: "Globe unroll lab",
  robots: { index: false, follow: false },
};

export default function GlobeUnrollLabPage() {
  if (process.env.VERCEL_ENV === "production") {
    notFound();
  }
  return (
    <main className="mx-auto flex w-full max-w-[1600px] flex-col gap-6 px-6 py-8">
      <GlobeUnrollLabClient />
    </main>
  );
}

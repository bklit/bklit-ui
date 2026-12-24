import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ParticleRevealsLabClient } from "./particle-reveals-lab-client";

/**
 * Lab: `<ParticleReveal>` on ring, pie, radial and funnel charts, with every
 * knob. "Save as default" rewrites the chart's preset in
 * `packages/ui/src/charts/particle-reveal/presets/`. 404 on production.
 */
export const metadata: Metadata = {
  title: "Particle reveals lab",
  robots: { index: false, follow: false },
};

export default function ParticleRevealsLabPage() {
  if (process.env.VERCEL_ENV === "production") {
    notFound();
  }
  return (
    <main className="mx-auto flex w-full max-w-[1600px] flex-col gap-4 px-6 py-6">
      <Suspense>
        <ParticleRevealsLabClient />
      </Suspense>
    </main>
  );
}

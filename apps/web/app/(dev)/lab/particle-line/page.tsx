import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ParticleLineLabClient } from "./particle-line-lab-client";

/**
 * Lab: ParticleLine in isolation — every reveal knob, plus a particle
 * transition when the data changes (`lab-particle-line.tsx`, a fork of
 * `packages/ui/src/charts/particle-line.tsx`). Saved configs land in
 * `_saved/`. 404 on production.
 */
export const metadata: Metadata = {
  title: "Particle line lab",
  robots: { index: false, follow: false },
};

export default function ParticleLineLabPage() {
  if (process.env.VERCEL_ENV === "production") {
    notFound();
  }
  return (
    <main className="mx-auto flex w-full max-w-[1600px] flex-col gap-6 px-6 py-8">
      <ParticleLineLabClient />
    </main>
  );
}

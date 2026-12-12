import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ShaderRevealLabClient } from "./shader-reveal-lab-client";

/**
 * Lab: GPU shader reveals as a chart plugin (`<ChartShaderReveal />`).
 * Rides the chart's own clip-reveal timing. 404 on production.
 */
export const metadata: Metadata = {
  title: "Shader reveal lab",
  robots: { index: false, follow: false },
};

export default function ShaderRevealLabPage() {
  if (process.env.VERCEL_ENV === "production") {
    notFound();
  }
  return (
    <main className="mx-auto flex w-full max-w-[1500px] flex-col gap-10 px-6 py-8">
      <ShaderRevealLabClient />
    </main>
  );
}

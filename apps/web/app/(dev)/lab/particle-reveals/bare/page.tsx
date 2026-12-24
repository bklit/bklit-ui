import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BareScene } from "./bare-scene";

/** One scene, no panel: `?chart=pie&scene=donut&particles=0&settings={"swirl":0}`. For screenshots. */
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function BareScenePage() {
  if (process.env.VERCEL_ENV === "production") {
    notFound();
  }
  return (
    <Suspense>
      <BareScene />
    </Suspense>
  );
}

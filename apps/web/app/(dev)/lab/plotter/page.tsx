import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PlotterLab } from "./plotter-lab";

export const metadata: Metadata = {
  title: "Plotter lab",
  robots: { index: false, follow: false },
};

export default function PlotterPage() {
  if (process.env.VERCEL_ENV === "production") {
    notFound();
  }
  return (
    <Suspense>
      <PlotterLab />
    </Suspense>
  );
}

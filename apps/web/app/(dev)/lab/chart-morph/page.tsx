import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TransitionLab } from "./transition-lab";

export const metadata: Metadata = {
  title: "Chart transitions",
  robots: { index: false, follow: false },
};

export default function ChartMorphPage() {
  if (process.env.VERCEL_ENV === "production") {
    notFound();
  }
  return <TransitionLab />;
}

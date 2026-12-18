import { GeistSans } from "geist/font/sans";
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { NuqsAdapter } from "nuqs/adapters/next/app";
import type { ReactNode } from "react";
import { SnapToaster } from "@/components/snap/snap-toaster";
import { SNAP_NAME, SNAP_TAGLINE } from "@/lib/snap/brand";

export const metadata: Metadata = {
  title: `${SNAP_NAME} · Bklit: ${SNAP_TAGLINE}`,
  description:
    "Paste data from a sheet, CSV or JSON, pick a theme, and copy a beautiful chart image to share.",
  // Prototype: keep it out of search until it has its own domain.
  robots: { index: false, follow: false },
};

/** Theme fonts beyond the site's (Cal Sans, Geist Mono, serif load globally). */
const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export default function SnapLayout({ children }: { children: ReactNode }) {
  return (
    <div className={`${GeistSans.variable} ${inter.variable}`}>
      <NuqsAdapter>{children}</NuqsAdapter>
      <SnapToaster />
    </div>
  );
}

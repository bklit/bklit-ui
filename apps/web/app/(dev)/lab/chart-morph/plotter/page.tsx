import { readFile } from "node:fs/promises";
import path from "node:path";
import { Icon } from "@bklitui/icons";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PrecisionPlayer } from "./precision-player";

export const metadata: Metadata = {
  title: "Plotter · Chart transitions",
  robots: { index: false, follow: false },
};

export default async function PlotterPage() {
  if (process.env.VERCEL_ENV === "production") {
    notFound();
  }
  const directory = path.join(process.cwd(), "app/(dev)/lab/chart-morph");
  const [full, compact] = await Promise.all([
    readFile(path.join(directory, "precision.svg"), "utf8"),
    readFile(path.join(directory, "precision-compact.svg"), "utf8"),
  ]);
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-12 px-5 py-8 sm:px-8 sm:py-16">
      <Link
        className="flex w-fit items-center gap-1 text-muted-foreground text-sm hover:text-foreground"
        href="/lab/chart-morph"
      >
        <Icon name="IconChevronLeft" size={14} /> Chart transitions
      </Link>
      <div className="grid items-center gap-8 border-y py-10 lg:grid-cols-[1fr_1.15fr] lg:py-16">
        <h1 className="text-balance font-bold font-heading text-4xl leading-[1.06] sm:text-5xl xl:text-6xl">
          Design engineered charts,{" "}
          <span className="block text-muted-foreground">with precision.</span>
        </h1>
        <Suspense fallback={<div className="aspect-[600/440] w-full" />}>
          <PrecisionPlayer>
            <div
              className="hidden min-[448px]:block"
              // biome-ignore lint/security/noDangerouslySetInnerHtml: static local SVG, no user input
              dangerouslySetInnerHTML={{ __html: full }}
            />
            <div
              className="min-[448px]:hidden"
              // biome-ignore lint/security/noDangerouslySetInnerHtml: static local SVG, no user input
              dangerouslySetInnerHTML={{ __html: compact }}
            />
          </PrecisionPlayer>
        </Suspense>
      </div>
    </main>
  );
}

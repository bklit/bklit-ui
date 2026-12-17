import type { Metadata } from "next";
import Link from "next/link";
import { BenchmarkPageClient } from "@/components/benchmarks/benchmark-page-client";
import { BenchmarkReference } from "@/components/benchmarks/benchmark-reference";
import { BenchmarkReproduce } from "@/components/benchmarks/benchmark-reproduce";
import {
  SiteDivider,
  SitePageHeader,
  siteContainerClassName,
} from "@/components/design/site-chrome";
import { pageMetadata } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const metadata: Metadata = pageMetadata({
  title: "React Chart Performance Benchmarks",
  description:
    "Bklit UI vs Recharts, TanStack Charts, ECharts, Nivo, Chart.js, ApexCharts, visx, MUI X Charts, Highcharts and Plotly: a dated reference run plus a live, in-browser benchmark of mount, update, hover, DOM size and bundle size.",
  path: "/benchmarks",
});

export default function BenchmarksPage() {
  return (
    <main className="flex flex-1 flex-col">
      <SitePageHeader
        description={
          <>
            Bklit UI against Recharts, TanStack Charts, ECharts, Nivo, Chart.js,
            ApexCharts, visx, MUI X Charts, Highcharts and Plotly. Below is a
            dated reference run, then the same benchmark live on your own device
            (Highcharts is in the reference run only, as its licence needs a
            paid licence on public websites). Every run uses the same seeded
            data, size, and chart type. Enter animations are shown for reference
            but never counted in the scores, and you can{" "}
            <Link
              className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
              href="#reproduce"
            >
              reproduce the reference run
            </Link>{" "}
            with one command. For features, licences and React Native support
            side by side, see{" "}
            <Link
              className="font-medium text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground"
              href="/compare"
            >
              Compare React chart libraries
            </Link>
            .
            <span className="mt-3 block text-muted-foreground/80 text-sm">
              This is a basic, informal comparison, not an official benchmark.
              Results depend on your device and browser, and on how each chart
              is configured here, so they may not be fully accurate or show any
              library at its best. All of these are excellent libraries; see
              their docs for recommended setups.
            </span>
          </>
        }
        title="Benchmarks"
      />
      <SiteDivider />
      <div className={cn(siteContainerClassName, "py-8 md:py-12")}>
        <BenchmarkReference />
      </div>
      <SiteDivider />
      <BenchmarkPageClient />
      <SiteDivider />
      <div
        className={cn(siteContainerClassName, "scroll-mt-20 py-8 md:py-12")}
        id="reproduce"
      >
        <BenchmarkReproduce />
      </div>
    </main>
  );
}

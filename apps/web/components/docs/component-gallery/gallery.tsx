import { Icon } from "@bklitui/icons";
import Link from "next/link";
import type { ReactNode } from "react";
import { HeroMorph } from "@/components/design/hero-morph";
import { HomeHeroSection } from "@/components/design/home-hero-section";
import { getChartIllustration } from "@/components/illustrations/chart-illustrations";
import { source } from "@/lib/source";
import { Diagram, getPlate } from "./catalogue";
import "./ink.css";

export function ComponentGallery({ actions }: { actions: ReactNode }) {
  const charts = source
    .getPages()
    .filter((page) => page.slugs[0] === "components" && page.slugs.length === 2)
    .sort((a, b) => (a.data.title ?? "").localeCompare(b.data.title ?? ""));

  return (
    <article className="@container lg:border-s">
      <HomeHeroSection>
        <header className="grid @2xl:grid-cols-[1.1fr_1fr] items-center gap-x-4 @3xl:px-9 px-6 @2xl:py-6 pt-10">
          <div className="flex flex-col items-start gap-5">
            <h1 className="text-balance font-semibold text-[clamp(2.5rem,5.2cqi,4rem)] leading-[1.05] tracking-tight">
              Chart <span className="text-muted-foreground">components</span>
            </h1>
            <p className="max-w-md text-pretty @4xl:text-lg text-muted-foreground leading-relaxed">
              Explore {charts.length} React components for shadcn/ui. Pick a
              chart for live examples, installation and API details.
            </p>
            <div className="flex flex-wrap items-center gap-2">{actions}</div>
          </div>
          <div className="mx-auto w-full max-w-md">
            <HeroMorph />
          </div>
        </header>
      </HomeHeroSection>
      <div className="grid @min-[44rem]:grid-cols-3 @min-[60rem]:grid-cols-4 @xl:grid-cols-2 gap-px border-y bg-border">
        {charts.map((page, i) => {
          const slug = page.slugs[1] ?? "";
          const plate = getPlate(slug);
          return (
            <Link
              className="group flex min-w-0 flex-col bg-sidebar @min-[68rem]:px-6 px-5 py-6 transition-colors hover:bg-background focus-visible:z-10 focus-visible:outline-2 focus-visible:-outline-offset-2"
              href={page.url}
              key={page.url}
            >
              <span className="flex items-center justify-between font-mono text-muted-foreground text-xs">
                Fig. {String(i + 1).padStart(2, "0")}
                <Icon
                  className="group-hover:text-foreground motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5"
                  name="IconArrowUpRight"
                  size={18}
                />
              </span>
              <div className="mx-auto my-6 w-full max-w-56">
                {plate ? (
                  <Diagram Drawing={plate[0]} />
                ) : (
                  getChartIllustration(slug)
                )}
              </div>
              <h2 className="font-medium @min-[70rem]:text-2xl text-xl tracking-tight">
                {page.data.title}
              </h2>
              <p className="mt-2 max-w-xs text-pretty text-muted-foreground text-sm leading-relaxed">
                {plate?.[1] ?? page.data.description}
              </p>
            </Link>
          );
        })}
      </div>
    </article>
  );
}

import type { ReactNode } from "react";
import { HeroMorph } from "@/components/design/hero-morph";
import { HomeHeroSection } from "@/components/design/home-hero-section";
import { cn } from "@/lib/utils";

/** Two-tone heading beside the morphing chart, above a `FigureGrid`. */
export function GalleryHero({
  title,
  description,
  children,
  className,
}: {
  title: ReactNode;
  description: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <HomeHeroSection>
      <header
        className={cn(
          "grid @2xl:grid-cols-[1.1fr_1fr] items-center gap-x-4 @3xl:px-9 px-6 @2xl:py-6 pt-10",
          className
        )}
      >
        <div className="flex min-w-0 flex-col items-start gap-5">
          <h1 className="text-balance font-semibold text-[clamp(2.5rem,5.2cqi,4rem)] leading-[1.05] tracking-tight">
            {title}
          </h1>
          <p className="max-w-md text-pretty @4xl:text-lg text-muted-foreground leading-relaxed">
            {description}
          </p>
          {children}
        </div>
        <div className="mx-auto w-full max-w-md">
          <HeroMorph />
        </div>
      </header>
    </HomeHeroSection>
  );
}

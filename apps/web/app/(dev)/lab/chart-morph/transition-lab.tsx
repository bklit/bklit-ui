"use client";

import { Icon } from "@bklitui/icons";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { HeroChartCarousel } from "@/components/design/hero-chart-carousel";
import { HomeHeroSection } from "@/components/design/home-hero-section";
import { Button } from "@/components/ui/button";
import { useHomeChartCompact } from "@/lib/home-chart-margin";
import { cn } from "@/lib/utils";
import { AuroraDonut, JitterScatter, ParticleLines } from "./transition-charts";

const scenes = [
  { name: "Line", effect: "Particle reveal", Chart: ParticleLines },
  { name: "Donut", effect: "Aurora shader", Chart: AuroraDonut },
  { name: "Scatter", effect: "Jitter", Chart: JitterScatter },
] as const;

// Slide a feathered edge across the plot without translating the chart itself.
const sweep = {
  maskImage: "linear-gradient(to right, transparent 42%, black 58%)",
  maskSize: "240% 100%",
  maskRepeat: "no-repeat",
  maskPosition: "100% 0%",
};

export function TransitionLab() {
  const compact = useHomeChartCompact();
  const reduced = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [replay, setReplay] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [visible, setVisible] = useState(false);
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const running = playing && visible && !reduced;
  const { Chart, name, effect } = scenes[index] ?? scenes[0];

  useEffect(() => {
    const gl = document.createElement("canvas").getContext("webgl");
    setWebgl(Boolean(gl));
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    const update = () => setVisible(!document.hidden);
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-8 sm:px-8 sm:py-16">
      <nav
        aria-label="Lab navigation"
        className="flex items-center justify-between text-muted-foreground text-sm"
      >
        <Link
          className="flex items-center gap-1 hover:text-foreground"
          href="/"
        >
          <Icon name="IconChevronLeft" size={14} /> Homepage
        </Link>
        <Link
          className="flex items-center gap-1 hover:text-foreground"
          href="/lab/chart-morph/plotter"
        >
          Plotter <Icon name="IconChevronRight" size={14} />
        </Link>
      </nav>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-heading text-3xl sm:text-4xl">Chart transitions</h1>
        <div className="flex items-center gap-2 motion-reduce:hidden">
          <Button
            aria-label="Replay entrance"
            onClick={() => setReplay((value) => value + 1)}
            size="icon"
            title="Replay entrance"
            variant="outline"
          >
            <Icon name="IconArrowRotateClockwise" />
          </Button>
          <Button className="min-w-20" onClick={() => setPlaying(!playing)}>
            {playing ? "Pause" : "Play"}
          </Button>
        </div>
      </div>
      <section
        aria-label="Chart sequence"
        aria-roledescription="carousel"
        className="rounded-2xl border bg-card"
      >
        <div className="relative h-72 sm:h-96">
          <AnimatePresence initial={false} mode="wait">
            <motion.div
              aria-label={`${name} chart · ${effect}`}
              className="absolute inset-0 flex items-center justify-center p-3 sm:p-8"
              exit={reduced ? undefined : { maskPosition: "0% 0%" }}
              key={name}
              role="group"
              style={sweep}
              transition={{ duration: 0.65, ease: [0.65, 0, 0.35, 1] }}
            >
              {webgl !== null && (
                <Chart
                  animate={!reduced}
                  compact={compact}
                  key={replay}
                  webgl={webgl}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </div>
        <div className="grid grid-cols-3 border-t">
          {scenes.map((scene, i) => (
            <button
              aria-pressed={i === index}
              className={cn(
                "relative flex cursor-pointer flex-col items-center gap-1 py-5 text-sm outline-offset-[-4px]",
                i !== index && "text-muted-foreground hover:text-foreground"
              )}
              key={scene.name}
              onClick={() => {
                setPlaying(false);
                setIndex(i);
              }}
              type="button"
            >
              {i === index && (
                <motion.span
                  animate={{ scaleX: 1 }}
                  aria-hidden
                  className="absolute inset-x-0 -top-px h-0.5 origin-left bg-foreground"
                  initial={running ? { scaleX: 0 } : false}
                  key={`${running}-${replay}`}
                  onAnimationComplete={() => {
                    if (running) {
                      setIndex((i + 1) % scenes.length);
                    }
                  }}
                  transition={{ duration: 5, ease: "linear" }}
                />
              )}
              <span className="font-medium">{scene.name}</span>
              <span className="text-muted-foreground text-xs">
                {scene.effect}
              </span>
            </button>
          ))}
        </div>
      </section>
      <HomeHeroSection>
        <h2 className="mb-6 border-t pt-8 font-heading text-2xl">
          Category carousel
        </h2>
        <HeroChartCarousel />
      </HomeHeroSection>
    </main>
  );
}

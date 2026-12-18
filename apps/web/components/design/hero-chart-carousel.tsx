"use client";

import { Icon } from "@bklitui/icons";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  FinancialChart,
  StandardChart,
  TechChart,
} from "@/components/design/hero-charts";
import { useHeroMotionPaused } from "@/components/design/home-hero-section";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs";

const slides = [
  {
    category: "Standard",
    title: "Area Chart",
    slug: "area-chart",
    Chart: StandardChart,
  },
  {
    category: "Financial",
    title: "Candlestick Chart",
    slug: "candlestick-chart",
    Chart: FinancialChart,
  },
  {
    category: "Tech",
    title: "Segmented Bar Chart",
    slug: "bar-chart",
    Chart: TechChart,
  },
] as const;

export function HeroChartCarousel() {
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [inspecting, setInspecting] = useState(false);
  const offscreen = useHeroMotionPaused();
  const reducedMotion = useReducedMotion();
  const { Chart, slug, title } = slides[index] ?? slides[0];
  const animate = !reducedMotion && direction !== 0;

  useEffect(() => {
    if (!playing || offscreen || inspecting || reducedMotion) {
      return;
    }
    const timer = setInterval(() => {
      setDirection(1);
      setIndex((current) => (current + 1) % slides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [playing, offscreen, inspecting, reducedMotion]);

  function select(next: number) {
    setPlaying(false);
    setDirection(Math.sign(next - index));
    setIndex((next + slides.length) % slides.length);
  }

  return (
    <section
      aria-label="Chart showcase"
      aria-roledescription="carousel"
      className="min-w-0"
    >
      <Tabs
        className="gap-3"
        onValueChange={(value) => select(Number(value))}
        value={index}
      >
        <div className="flex items-center justify-between gap-2">
          <Link
            className="inline-flex items-center gap-1 font-medium text-sm hover:underline"
            href={`/charts/${slug}`}
            onFocus={() => setPlaying(false)}
          >
            <span aria-live={playing ? "off" : "polite"}>{title}</span>
            <Icon
              className="text-muted-foreground"
              name="IconArrowUpRight"
              size={16}
            />
          </Link>
          <div className="flex items-center gap-1">
            <span
              aria-hidden
              className="mr-2 font-mono text-muted-foreground text-xs tabular-nums max-sm:hidden"
            >
              0{index + 1} / 0{slides.length}
            </span>
            <Button
              aria-label="Previous chart"
              onClick={() => select(index - 1)}
              size="icon"
              variant="ghost"
            >
              <Icon name="IconChevronLeft" />
            </Button>
            <Button
              aria-label={playing ? "Pause slideshow" : "Play slideshow"}
              className="motion-reduce:hidden"
              onClick={() => setPlaying(!playing)}
              size="icon"
              variant="ghost"
            >
              {playing ? (
                <svg aria-hidden fill="currentColor" viewBox="0 0 24 24">
                  <title>Pause</title>
                  <path d="M5 4h4v16H5zm10 0h4v16h-4z" />
                </svg>
              ) : (
                <Icon name="IconPlay" />
              )}
            </Button>
            <Button
              aria-label="Next chart"
              onClick={() => select(index + 1)}
              size="icon"
              variant="ghost"
            >
              <Icon name="IconChevronRight" />
            </Button>
          </div>
        </div>
        <TabsPanel
          className="relative h-56 flex-none overflow-clip sm:h-72 xl:h-80"
          onFocus={() => setPlaying(false)}
          onPointerEnter={() => setInspecting(true)}
          onPointerLeave={() => setInspecting(false)}
          value={index}
        >
          <AnimatePresence custom={direction} initial={false}>
            <motion.div
              animate={{ opacity: 1, x: 0, scale: 1 }}
              className="absolute inset-0"
              exit="leave"
              initial={
                animate ? { opacity: 0, x: direction * 32, scale: 0.97 } : false
              }
              key={slug}
              transition={{
                duration: animate ? 0.42 : 0,
                ease: [0.22, 1, 0.36, 1],
              }}
              variants={{
                leave: (dir: number) => ({
                  opacity: 0,
                  x: reducedMotion ? 0 : -dir * 24,
                  scale: reducedMotion ? 1 : 0.97,
                  transition: { duration: reducedMotion ? 0 : 0.2 },
                }),
              }}
            >
              <Chart animate={animate} />
            </motion.div>
          </AnimatePresence>
        </TabsPanel>
        <TabsList
          activateOnFocus
          aria-label="Chart category"
          className="self-center motion-reduce:[&_*]:transition-none"
        >
          {slides.map(({ category }, i) => (
            <TabsTab key={category} value={i}>
              {category}
            </TabsTab>
          ))}
        </TabsList>
      </Tabs>
    </section>
  );
}

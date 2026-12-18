"use client";

import { Icon } from "@bklitui/icons";
import type {
  ShaderRevealEffect,
  ShaderRevealLightProps,
} from "@bklitui/ui/charts";
import Link from "next/link";
import { useState } from "react";
import { drawEffects } from "@/components/design/plotter/fields";
import { Plotter } from "@/components/design/plotter/plotter";
import {
  SiteDivider,
  siteContainerClassName,
} from "@/components/design/site-chrome";
import { ParticleLineFigure } from "@/components/home-showcase/home-showcase-section";
import { Button } from "@/components/ui/button";
import { useInViewOnce } from "@/lib/use-in-view-once";
import { cn } from "@/lib/utils";
import {
  SHADER_CHART_KINDS,
  SHADER_EFFECT_PRESETS,
  type ShaderChartKind,
  ShaderRevealChart,
} from "./shader-reveal-chart";

const DOCS_URL = "/docs/utility/shader-reveal";

interface EffectCard {
  kind: ShaderChartKind;
  effect: ShaderRevealEffect;
  palette: NonNullable<ShaderRevealLightProps["palette"]>;
  paletteLabel: string;
  blurb: string;
}

/** One card per tested chart; every public effect appears at least once. */
const CARDS: readonly EffectCard[] = [
  {
    kind: "area",
    effect: "aurora",
    palette: "siri",
    paletteLabel: "Siri",
    blurb: "A band of light follows the curve and spills into the fill.",
  },
  {
    kind: "line",
    effect: "strings",
    palette: "aurora",
    paletteLabel: "Aurora",
    blurb: "Strands of light wave around each line.",
  },
  {
    kind: "bar",
    effect: "glitch",
    palette: "siri",
    paletteLabel: "Siri",
    blurb: "Rows tear and colour channels split as bars rise.",
  },
  {
    kind: "pie",
    effect: "matrix",
    palette: "aurora",
    paletteLabel: "Aurora",
    blurb: "Glyph rain falls through each slice.",
  },
  {
    kind: "donut",
    effect: "electric",
    palette: "ember",
    paletteLabel: "Ember",
    blurb: "Sparks trace the edge of each slice.",
  },
  {
    kind: "radar",
    effect: "aurora",
    palette: "ember",
    paletteLabel: "Ember",
    blurb: "A warm glow spreads from the centre to each point.",
  },
];

const chartLabel = (kind: ShaderChartKind) =>
  SHADER_CHART_KINDS.find((k) => k.value === kind)?.label ?? kind;

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function EffectCardView({
  card,
  number,
}: {
  card: EffectCard;
  number: number;
}) {
  const [replay, setReplay] = useState(0);
  // Mount (and so reveal) only once the card scrolls into view.
  const { ref, inView } = useInViewOnce({ rootMargin: "0px", threshold: 0.35 });
  const title = capitalize(card.effect);
  const chart = chartLabel(card.kind);

  return (
    <article className="flex min-w-0 flex-col bg-sidebar px-5 pt-4 pb-7 transition-colors hover:bg-background xl:px-8">
      <div className="flex items-center justify-between">
        <span className="font-mono text-muted-foreground text-xs">
          Fig. {String(number).padStart(2, "0")}
        </span>
        <button
          aria-label={`Replay ${title} on the ${chart.toLowerCase()} chart`}
          className="grid size-11 cursor-pointer place-items-center rounded-lg text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2"
          onClick={() => setReplay((r) => r + 1)}
          title="Replay animation"
          type="button"
        >
          <Icon name="IconArrowRotateClockwise" size={16} />
        </button>
      </div>
      <div
        className="flex h-68 min-w-0 items-center justify-center xl:h-80"
        ref={ref}
      >
        {inView && (
          <ShaderRevealChart
            compact
            kind={card.kind}
            light={{
              effect: card.effect,
              palette: card.palette,
              ...SHADER_EFFECT_PRESETS[card.effect],
            }}
            replayKey={replay}
          />
        )}
      </div>
      <div className="mt-3 flex items-center justify-between gap-2">
        <h2 className="font-medium text-xl tracking-tight xl:text-2xl">
          {title} <span className="text-muted-foreground">· {chart}</span>
        </h2>
        <Link
          aria-label={`${title} ${chart.toLowerCase()} shader settings`}
          className="group inline-flex min-h-11 items-center gap-1.5 rounded-sm font-medium text-muted-foreground text-sm transition-colors hover:text-foreground focus-visible:outline-2"
          href={`${DOCS_URL}#${card.effect}`}
        >
          Docs
          <Icon
            className="motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5"
            name="IconArrowUpRight"
            size={16}
          />
        </Link>
      </div>
      <p className="max-w-sm text-pretty text-muted-foreground text-sm leading-relaxed">
        {card.blurb} {card.paletteLabel} palette.
      </p>
    </article>
  );
}

export function EffectsHeader() {
  return (
    <header
      className={cn(
        siteContainerClassName,
        "grid items-center gap-x-4 py-10 lg:grid-cols-2 lg:py-6"
      )}
    >
      <div className="flex flex-col items-start gap-5 sm:px-6 xl:ps-12">
        <h1 className="font-semibold text-[clamp(2.5rem,7vw,4.5rem)] leading-[1.05] tracking-tight">
          Chart <span className="text-muted-foreground">effects</span>
        </h1>
        <p className="max-w-md text-pretty text-muted-foreground leading-relaxed sm:text-lg">
          Watch a line break into particles as the data changes, or add a shader
          that follows your pointer across a chart.
        </p>
        <Button render={<Link href={DOCS_URL} />} size="lg">
          Read the docs
        </Button>
      </div>
      <Plotter draw={drawEffects} size="wide" />
    </header>
  );
}

export function EffectsGrid() {
  return (
    <>
      <section
        aria-label="Chart effects"
        className="relative left-1/2 grid w-screen max-w-[calc(var(--site-container-max)+1.5rem)] -translate-x-1/2 grid-cols-1 gap-px bg-border sm:grid-cols-2 lg:grid-cols-3"
      >
        <ParticleLineFigure number={1} />
        {CARDS.map((card, index) => (
          <EffectCardView
            card={card}
            key={`${card.kind}-${card.effect}`}
            number={index + 2}
          />
        ))}
      </section>
      <SiteDivider />
    </>
  );
}

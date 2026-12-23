"use client";

import { Icon } from "@bklitui/icons";
import type {
  ShaderRevealEffect,
  ShaderRevealLightProps,
} from "@bklitui/ui/charts";
import dynamic from "next/dynamic";
import Link from "next/link";
import { type ReactNode, useState } from "react";
import { ChartMountPlaceholder } from "@/components/design/chart-mount-placeholder";
import { drawEffects } from "@/components/design/plotter/fields";
import { Plotter } from "@/components/design/plotter/plotter";
import {
  SiteDivider,
  SiteSectionHeader,
  siteContainerClassName,
} from "@/components/design/site-chrome";
import {
  ChartFigure,
  type Figure,
  ParticleLineFigure,
} from "@/components/home-showcase/home-showcase-section";
import { Button } from "@/components/ui/button";
import { useDeferredInViewOnce } from "@/lib/use-deferred-in-view-once";
import { cn } from "@/lib/utils";
import type { ParticleChartKind } from "./particle-reveal-chart";
import {
  SHADER_CHART_KINDS,
  SHADER_EFFECT_PRESETS,
  type ShaderChartKind,
} from "./shader-reveal-options";

const ShaderRevealChart = dynamic(
  () => import("./shader-reveal-chart").then((mod) => mod.ShaderRevealChart),
  { loading: () => <ChartMountPlaceholder />, ssr: false }
);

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
  const { ref, mounted } = useDeferredInViewOnce({
    mountKey: `shader-${card.kind}`,
    rootMargin: "0px",
    threshold: 0.35,
  });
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
        {mounted ? (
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
        ) : (
          <ChartMountPlaceholder />
        )}
      </div>
      <div className="mt-3 flex items-center justify-between gap-2">
        <h3 className="font-medium text-xl tracking-tight xl:text-2xl">
          {title} <span className="text-muted-foreground">· {chart}</span>
        </h3>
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

const PARTICLE_DOCS_URL = "/docs/utility/particle-reveal";

const particleFigure = (
  kind: ParticleChartKind,
  chart: "funnel-chart" | "pie-chart" | "radial-chart" | "ring-chart",
  title: string,
  description?: string
): Figure => {
  const docs = `/docs/components/${chart}#particle-reveal`;
  return {
    id: `particle-${kind}`,
    chart,
    title,
    description,
    docs,
    action: description
      ? {
          label: "Settings",
          href: `${PARTICLE_DOCS_URL}#settings`,
          name: "Particle reveal settings",
        }
      : { label: "Docs", href: docs, name: `${title} particle docs` },
  };
};

/** One of each chart that takes `ParticleReveal`, then three finer variants. */
const PARTICLE_FIGURES: readonly Figure[] = [
  particleFigure("ring", "ring-chart", "Rings"),
  particleFigure("donut", "pie-chart", "Donut"),
  particleFigure("bars", "radial-chart", "Radial bars"),
  particleFigure(
    "funnel",
    "funnel-chart",
    "Funnel",
    "Particles stream in from the stage before and settle as each segment draws. The chart keeps its own timing."
  ),
  particleFigure("ticks", "pie-chart", "Ticks"),
  particleFigure("dots", "radial-chart", "Radial dots"),
  particleFigure("area", "radial-chart", "Radial area"),
];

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
          Form a chart out of particles as it enters, or add a shader that
          follows your pointer across it. Both work with charts you already
          have.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button render={<Link href="#particles" />} size="lg">
            Particles
          </Button>
          <Button render={<Link href="#shaders" />} size="lg" variant="outline">
            Shaders
          </Button>
        </div>
      </div>
      <Plotter draw={drawEffects} size="wide" />
    </header>
  );
}

function EffectsSection({
  id,
  title,
  description,
  docs,
  docsLabel,
  children,
}: {
  id: string;
  title: string;
  description: string;
  docs: string;
  docsLabel: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={`${id}-title`}
      className="scroll-mt-(--site-header-height)"
      id={id}
    >
      <div className={cn(siteContainerClassName, "pt-10 lg:pt-14")}>
        <SiteSectionHeader
          action={
            <Button render={<Link href={docs} />} variant="outline">
              {docsLabel}
            </Button>
          }
          description={description}
          title={title}
          titleId={`${id}-title`}
        />
      </div>
      <SiteDivider />
      {children}
      <SiteDivider />
    </section>
  );
}

const gridClassName =
  "relative left-1/2 grid w-screen max-w-[calc(var(--site-container-max)+1.5rem)] -translate-x-1/2 grid-cols-1 gap-px bg-border";

export function EffectsGrid() {
  const shadersFrom = PARTICLE_FIGURES.length + 2;
  return (
    <>
      <EffectsSection
        description="Lines, rings, pies, radials and funnels that assemble from thousands of particles, then rest as plain SVG."
        docs={PARTICLE_DOCS_URL}
        docsLabel="Particle docs"
        id="particles"
        title="Particles"
      >
        <div className={cn(gridClassName, "md:grid-cols-3")}>
          <ParticleLineFigure number={1} />
          {PARTICLE_FIGURES.map((figure, index) => (
            <ChartFigure figure={figure} key={figure.id} number={index + 2} />
          ))}
        </div>
      </EffectsSection>
      <EffectsSection
        description="A WebGL light that rides the edge of a chart as it draws, then wakes around your pointer."
        docs={DOCS_URL}
        docsLabel="Shader docs"
        id="shaders"
        title="Shaders"
      >
        <div className={cn(gridClassName, "sm:grid-cols-2 lg:grid-cols-3")}>
          {CARDS.map((card, index) => (
            <EffectCardView
              card={card}
              key={`${card.kind}-${card.effect}`}
              number={index + shadersFrom}
            />
          ))}
        </div>
      </EffectsSection>
    </>
  );
}

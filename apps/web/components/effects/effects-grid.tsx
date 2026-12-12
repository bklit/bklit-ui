"use client";

import { Icon } from "@bklitui/icons";
import type {
  ShaderRevealEffect,
  ShaderRevealLightProps,
} from "@bklitui/ui/charts";
import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Frame, FramePanel } from "@/components/ui/frame";
import { useInViewOnce } from "@/lib/use-in-view-once";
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
    blurb: "Iridescent light rides the sweep and washes the fill.",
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
    blurb: "Bolts re-strike along the edge of the ring.",
  },
  {
    kind: "radar",
    effect: "aurora",
    palette: "ember",
    paletteLabel: "Ember",
    blurb: "A warm palette on the same light, opening from the centre.",
  },
];

const chartLabel = (kind: ShaderChartKind) =>
  SHADER_CHART_KINDS.find((k) => k.value === kind)?.label ?? kind;

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function EffectCardView({
  card,
  replayAll,
}: {
  card: EffectCard;
  replayAll: number;
}) {
  const [replay, setReplay] = useState(0);
  // Mount (and so reveal) only once the card scrolls into view.
  const { ref, inView } = useInViewOnce({ rootMargin: "0px", threshold: 0.35 });
  const title = capitalize(card.effect);
  const chart = chartLabel(card.kind);

  return (
    <Frame className="h-full">
      <FramePanel className="flex min-h-[260px] items-center justify-center overflow-hidden p-4 sm:min-h-[300px] sm:p-5">
        <div
          className="flex w-full items-center justify-center self-stretch"
          ref={ref}
        >
          {inView ? (
            <ShaderRevealChart
              compact
              kind={card.kind}
              light={{
                effect: card.effect,
                palette: card.palette,
                ...SHADER_EFFECT_PRESETS[card.effect],
              }}
              replayKey={`${replayAll}-${replay}`}
            />
          ) : null}
        </div>
      </FramePanel>
      <div className="flex items-start justify-between gap-3 px-3 pt-3 pb-2">
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 className="m-0 font-medium text-foreground text-sm">
            {title}
            <span className="font-normal text-muted-foreground">
              {" "}
              · {chart}
            </span>
          </h2>
          <p className="m-0 text-pretty text-muted-foreground text-xs">
            {card.blurb}{" "}
            <span className="text-muted-foreground/72">
              {card.paletteLabel} palette.
            </span>
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          <Button
            aria-label={`Replay ${title} on the ${chart.toLowerCase()} chart`}
            onClick={() => setReplay((r) => r + 1)}
            size="icon-sm"
            title="Replay"
            variant="ghost"
          >
            <Icon name="IconArrowRotateClockwise" />
          </Button>
          <Button
            aria-label="Shader reveal docs"
            render={<Link href={`${DOCS_URL}#effects`} />}
            size="icon-sm"
            title="Docs"
            variant="ghost"
          >
            <Icon name="IconArrowUpRight" />
          </Button>
        </div>
      </div>
    </Frame>
  );
}

export function EffectsGrid() {
  const [replayAll, setReplayAll] = useState(0);
  return (
    <section aria-label="Shader reveal effects" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="m-0 text-muted-foreground text-sm">
          Hover a chart to wake the effect under the pointer.
        </p>
        <Button
          onClick={() => setReplayAll((r) => r + 1)}
          size="sm"
          variant="outline"
        >
          <Icon name="IconArrowRotateClockwise" />
          Replay all
        </Button>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
        {CARDS.map((card) => (
          <EffectCardView
            card={card}
            key={`${card.kind}-${card.effect}`}
            replayAll={replayAll}
          />
        ))}
      </div>
    </section>
  );
}

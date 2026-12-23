"use client";

import { Icon } from "@bklitui/icons";
import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { ChartMountPlaceholder } from "@/components/design/chart-mount-placeholder";
import type { ParticleChartKind } from "@/components/effects/particle-reveal-chart";
import type { HomeShowcaseId } from "@/components/home-components";
import { useDeferredInViewOnce } from "@/lib/use-deferred-in-view-once";

const loadArea = () => import("@/components/home-area-chart");
const Area = dynamic(
  () => loadArea().then((mod) => mod.HomeShowcaseAreaChart),
  { loading: () => <ChartMountPlaceholder />, ssr: false }
);
const Chart = dynamic(
  () =>
    import("@/components/home-components").then((mod) => mod.HomeShowcaseChart),
  { loading: () => <ChartMountPlaceholder />, ssr: false }
);

const PriceVolume = dynamic(
  () =>
    import("@/components/charts/price-volume").then((mod) => mod.PriceVolume),
  { loading: () => <ChartMountPlaceholder />, ssr: false }
);
const GlobeMinimal = dynamic(
  () =>
    import("@/components/charts/globe/globe-examples").then(
      (mod) => mod.GlobeMinimalExample
    ),
  { loading: () => <ChartMountPlaceholder />, ssr: false }
);
const SeasonalTemperature = dynamic(
  () =>
    import("@/components/charts/radial/seasonal-temperature").then(
      (mod) => mod.SeasonalTemperature
    ),
  { loading: () => <ChartMountPlaceholder />, ssr: false }
);
const Particle = dynamic(
  () => import("./particle-line").then((mod) => mod.HomeParticleLine),
  { loading: () => <ChartMountPlaceholder />, ssr: false }
);

const ParticleReveal = dynamic(
  () =>
    import("@/components/effects/particle-reveal-chart").then(
      (mod) => mod.ParticleRevealChart
    ),
  { loading: () => <ChartMountPlaceholder />, ssr: false }
);

const PARTICLE_REVEAL_PREFIX = "particle-";
type ParticleRevealFigureId =
  `${typeof PARTICLE_REVEAL_PREFIX}${ParticleChartKind}`;

const isParticleReveal = (id: FigureId): id is ParticleRevealFigureId =>
  id.startsWith(PARTICLE_REVEAL_PREFIX);

export type FigureId =
  | HomeShowcaseId
  | "composed"
  | "globe"
  | "radial"
  | "particle"
  | ParticleRevealFigureId;

function ChartContent({ id }: { id: FigureId }) {
  if (isParticleReveal(id)) {
    return (
      <ParticleReveal
        kind={id.slice(PARTICLE_REVEAL_PREFIX.length) as ParticleChartKind}
      />
    );
  }
  switch (id) {
    case "line":
      return <Area />;
    case "particle":
      return <Particle />;
    case "composed":
      return <PriceVolume className="h-full" />;
    case "globe":
      return (
        <div className="w-full max-w-64 lg:max-w-80">
          <GlobeMinimal aspectRatio="1 / 1" />
        </div>
      );
    case "radial":
      return (
        <SeasonalTemperature
          className="max-w-64 lg:max-w-80"
          readout="center"
        />
      );
    default:
      return <Chart id={id} />;
  }
}

export function LiveChart({ id, title }: { id: FigureId; title: string }) {
  const { ref, mounted } = useDeferredInViewOnce({
    mountKey: `showcase-${id}`,
    // Particles are all entrance: start them in view, not just below it.
    ...(isParticleReveal(id)
      ? { rootMargin: "0px", threshold: 0.35 }
      : { rootMargin: "120px" }),
  });
  useEffect(() => {
    if (id === "line") {
      loadArea();
    }
  }, [id]);
  const [iteration, replay] = useState(0);
  return (
    <>
      <div
        className="absolute inset-0 flex min-w-0 items-center justify-center"
        ref={ref}
      >
        {mounted ? (
          <div
            className="flex size-full min-w-0 items-center justify-center"
            key={iteration}
          >
            <ChartContent id={id} />
          </div>
        ) : (
          <ChartMountPlaceholder />
        )}
      </div>
      <button
        aria-label={`Replay ${title}`}
        className="absolute -top-11 right-0 z-10 grid size-11 cursor-pointer place-items-center rounded-lg text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2"
        onClick={() => replay((n) => n + 1)}
        title="Replay animation"
        type="button"
      >
        <Icon name="IconArrowRotateClockwise" size={16} />
      </button>
    </>
  );
}

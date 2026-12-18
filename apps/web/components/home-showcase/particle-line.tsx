"use client";

import {
  Background,
  ChartTooltip,
  LineChart,
  ParticleLine,
  XAxis,
} from "@bklitui/ui/charts";
import { useCallback, useState } from "react";
import {
  PARTICLE_LINE_TONES,
  particleLineDocsData,
  particleLineDocsDatasets,
} from "@/components/docs/particle-line-demo";
import {
  HomeSelectionDemo,
  SegmentChangeBadge,
} from "@/components/home-area-selection-demo";
import { homeTooltipPanelStyle } from "@/lib/home-tooltip-style";

const { primary } = PARTICLE_LINE_TONES.comet;

export function HomeParticleLine() {
  const [index, setIndex] = useState(0);
  const nextData = useCallback(() => {
    setIndex((i) => (i + 1) % particleLineDocsDatasets.length);
  }, []);

  return (
    <>
      <button
        className="absolute -top-11 right-12 z-10 h-11 cursor-pointer rounded-sm px-2 font-medium text-muted-foreground text-sm transition-colors hover:text-foreground focus-visible:outline-2"
        onClick={nextData}
        type="button"
      >
        New data
      </button>
      <LineChart
        aspectRatio="5 / 2"
        className="min-h-56 w-full"
        data={particleLineDocsDatasets[index] ?? particleLineDocsData}
        margin={{ top: 32, right: 24, bottom: 36, left: 24 }}
      >
        <Background
          fadeHorizontalLength={30}
          fadeVerticalLength={30}
          pattern="dots"
        />
        <ParticleLine
          colors={primary.colors}
          dataKey="visitors"
          effect="comet"
          stroke={primary.stroke}
        />
        <XAxis />
        <SegmentChangeBadge valueKey="visitors" />
        <HomeSelectionDemo onCycleComplete={nextData} />
        <ChartTooltip panelStyle={homeTooltipPanelStyle} />
      </LineChart>
    </>
  );
}

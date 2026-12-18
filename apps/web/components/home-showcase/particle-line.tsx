"use client";

import {
  Background,
  ChartTooltip,
  LineChart,
  ParticleLine,
  SegmentBackground,
  SegmentLineFrom,
  SegmentLineTo,
  useChartStable,
  XAxis,
} from "@bklitui/ui/charts";
import { useChartPortalContainer } from "@bklitui/ui/charts/chart-context";
import { useCallback, useState } from "react";
import { createPortal } from "react-dom";
import { useChartTheme } from "@/components/chart-theme/chart-theme-provider";
import {
  particleLineDocsData,
  particleLineDocsDatasets,
} from "@/components/docs/particle-line-demo";
import {
  HomeSelectionDemo,
  SegmentChangeBadge,
} from "@/components/home-area-selection-demo";
import { resolveStudioColorForPicker } from "@/lib/chart-theme-color";
import { homeTooltipPanelStyle } from "@/lib/home-tooltip-style";

// The WebGL canvas is outside the plot SVG. Blend only the tint above it,
// leaving the dashed edges and change badge in the normal chart layers.
function ParticleSegmentOverlay() {
  const { containerRef, innerHeight, innerWidth, margin } = useChartStable();
  const container = useChartPortalContainer(containerRef);
  return container
    ? createPortal(
        <svg
          aria-hidden
          className="pointer-events-none absolute z-1 mix-blend-color-dodge empty:hidden"
          height={innerHeight}
          style={{
            left: margin.left,
            top: margin.top,
            opacity: 0.16,
            maskImage: "linear-gradient(black, #0004)",
          }}
          width={innerWidth}
        >
          <SegmentBackground fill="var(--chart-1)" />
        </svg>,
        container
      )
    : null;
}

export function HomeParticleLine() {
  const { theme, editMode } = useChartTheme();
  // ParticleLine's shader needs hex, while chart palettes are stored as OKLCH.
  const { parseable: color } = resolveStudioColorForPicker(
    theme[editMode]["chart-1"]
  );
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
        className="isolate min-h-56 w-full bg-sidebar"
        data={particleLineDocsDatasets[index] ?? particleLineDocsData}
        margin={{ top: 32, right: 24, bottom: 36, left: 24 }}
      >
        <Background
          fadeHorizontalLength={30}
          fadeVerticalLength={30}
          pattern="dots"
        />
        <ParticleLine
          colors={[color]}
          dataKey="visitors"
          effect="comet"
          segment={{ frame: false }}
          stroke="var(--chart-1)"
        />
        <ParticleSegmentOverlay />
        <SegmentLineFrom stroke="var(--chart-1)" />
        <SegmentLineTo stroke="var(--chart-1)" />
        <XAxis />
        <SegmentChangeBadge valueKey="visitors" />
        <HomeSelectionDemo onCycleComplete={nextData} />
        <ChartTooltip panelStyle={homeTooltipPanelStyle} />
      </LineChart>
    </>
  );
}

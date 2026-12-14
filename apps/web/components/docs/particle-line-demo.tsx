"use client";

import {
  ChartTooltip,
  LineChart,
  PARTICLE_LINE_GOLD,
  ParticleLine,
  type ParticleLineEffect,
  type ParticleLineTransition,
  XAxis,
} from "@bklitui/ui/charts";
import { useState } from "react";
import { Button } from "@/components/ui/button";

/** One series' look: four colours cycled left → right, plus its tooltip colour. */
export interface ParticleLineTone {
  name: string;
  colors: readonly string[];
  stroke: string;
}

/** Primary + secondary tones per effect, shared by docs, gallery and recipe. */
export const PARTICLE_LINE_TONES: Record<
  ParticleLineEffect,
  { primary: ParticleLineTone; secondary: ParticleLineTone }
> = {
  assemble: {
    primary: { name: "gold", colors: PARTICLE_LINE_GOLD, stroke: "#ffd45e" },
    secondary: {
      name: "silver",
      colors: ["#7d8594", "#b4bcc9", "#8d95a3", "#d5dbe4"],
      stroke: "#b4bcc9",
    },
  },
  comet: {
    primary: {
      name: "ice blue",
      colors: ["#2b7fff", "#5cc8ff", "#3aa0ff", "#c8f0ff"],
      stroke: "#5cc8ff",
    },
    secondary: {
      name: "violet",
      colors: ["#7c4dff", "#b39dff", "#9575ff", "#e3d9ff"],
      stroke: "#b39dff",
    },
  },
  stardust: {
    primary: {
      name: "rose",
      colors: ["#ff3d7f", "#ff8fb8", "#ff5c9a", "#ffd6e6"],
      stroke: "#ff8fb8",
    },
    secondary: {
      name: "teal",
      colors: ["#13b5a6", "#6fe3d3", "#2fc9b8", "#c9fff6"],
      stroke: "#6fe3d3",
    },
  },
};

export interface ParticleLineDatum extends Record<string, unknown> {
  date: Date;
  visitors: number;
  previous: number;
}

/** 28 days of visitors (with last period) — a gentle trend and weekly rhythm. */
export const particleLineDocsData: ParticleLineDatum[] = Array.from(
  { length: 28 },
  (_, index) => {
    const trend = 1400 + index * 38;
    const weekly = Math.sin((index / 7) * Math.PI * 2) * 180;
    const noise = Math.sin(index * 2.3) * 90 + Math.cos(index * 1.1) * 60;
    const visitors = Math.round(trend + weekly + noise);
    return {
      date: new Date(2026, 0, 5 + index),
      visitors,
      previous: Math.round(visitors * 0.78 + Math.cos(index * 0.9) * 110),
    };
  }
);

/**
 * Same dates, different shapes and magnitudes — "New data" cycles through
 * these so every transition also rescales the y-domain. Deterministic, so
 * server and client render the same first frame.
 */
export const particleLineDocsDatasets: ParticleLineDatum[][] = [
  particleLineDocsData,
  particleLineDocsData.map(({ date }, index) => {
    const visitors = Math.round(
      5200 -
        index * 70 +
        Math.sin(index * 0.55) * 900 +
        Math.cos(index * 2.1) * 220
    );
    return {
      date,
      visitors,
      previous: Math.round(4800 + Math.cos(index * 0.4) * 700),
    };
  }),
  particleLineDocsData.map(({ date }, index) => {
    const spike = index % 9 === 4 ? 520 : 0;
    const visitors = Math.round(
      620 + Math.sin(index * 1.7) * 80 + spike + index * 6
    );
    return {
      date,
      visitors,
      previous: Math.round(560 + Math.sin(index * 0.9 + 1) * 60),
    };
  }),
  particleLineDocsData.map(({ date }, index) => {
    const step = Math.floor(index / 7);
    const visitors = Math.round(2400 + step * 420 + Math.sin(index * 3.1) * 90);
    return {
      date,
      visitors,
      previous: Math.round(2300 + step * 180 + Math.cos(index * 1.3) * 120),
    };
  }),
];

const MARGIN = { top: 28, right: 24, bottom: 36, left: 24 };

export function ParticleLineDemo({
  effect = "assemble",
  data = particleLineDocsData,
  primary = PARTICLE_LINE_TONES[effect].primary,
  secondary = PARTICLE_LINE_TONES[effect].secondary,
  transition,
}: {
  effect?: ParticleLineEffect;
  data?: ParticleLineDatum[];
  primary?: Pick<ParticleLineTone, "colors" | "stroke">;
  secondary?: Pick<ParticleLineTone, "colors" | "stroke">;
  transition?: false | ParticleLineTransition;
}) {
  return (
    <LineChart data={data} margin={MARGIN}>
      <ParticleLine
        colors={secondary.colors}
        dataKey="previous"
        density={3}
        effect={effect}
        spread={110}
        stroke={secondary.stroke}
        strokeWidth={1.5}
        transition={transition}
      />
      <ParticleLine
        colors={primary.colors}
        dataKey="visitors"
        effect={effect}
        stroke={primary.stroke}
        transition={transition}
      />
      <XAxis />
      <ChartTooltip />
    </LineChart>
  );
}

const list = (colors: readonly string[]) =>
  `[${colors.map((color) => `"${color}"`).join(", ")}]`;

/** Snippet for one effect — installed-project imports. */
export function particleLineSnippet(
  effect: ParticleLineEffect,
  component = "ParticleLineChart"
): string {
  const { primary, secondary } = PARTICLE_LINE_TONES[effect];
  return `"use client";

import { LineChart } from "@/components/charts/line-chart";
import { ParticleLine } from "@/components/charts/particle-line";
import { ChartTooltip } from "@/components/charts/tooltip";
import { XAxis } from "@/components/charts/x-axis";

const PRIMARY = ${list(primary.colors)};
const SECONDARY = ${list(secondary.colors)};

export function ${component}({
  data,
}: {
  data: { date: Date; visitors: number; previous: number }[];
}) {
  return (
    <LineChart
      data={data}
      margin={{ top: 28, right: 24, bottom: 36, left: 24 }}
    >
      <ParticleLine
        colors={SECONDARY}
        dataKey="previous"
        density={3}
        effect="${effect}"
        spread={110}
        stroke="${secondary.stroke}"
        strokeWidth={1.5}
      />
      <ParticleLine
        colors={PRIMARY}
        dataKey="visitors"
        effect="${effect}"
        stroke="${primary.stroke}"
      />
      <XAxis />
      <ChartTooltip />
    </LineChart>
  );
}
`;
}

export const particleLineColorList = list;

/** Gallery card: the docs chart plus a button that swaps in the next dataset. */
export function ParticleLineTransitionDemo({
  effect = "assemble",
}: {
  effect?: ParticleLineEffect;
}) {
  const [index, setIndex] = useState(0);
  const data =
    particleLineDocsDatasets[index % particleLineDocsDatasets.length] ??
    particleLineDocsData;
  return (
    <div className="relative w-full">
      <ParticleLineDemo data={data} effect={effect} />
      <Button
        className="absolute top-0 right-0"
        onClick={() => setIndex((i) => i + 1)}
        size="xs"
        type="button"
        variant="outline"
      >
        New data
      </Button>
    </div>
  );
}

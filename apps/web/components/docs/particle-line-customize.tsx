"use client";

import { Icon } from "@bklitui/icons";
import {
  PARTICLE_LINE_TRANSITIONS,
  type ParticleLineEffect,
  type ParticleLineTransition,
  type ParticleLineTransitionMode,
  type ParticleLineTransitionOrder,
} from "@bklitui/ui/charts";
import { useMemo, useState } from "react";
import {
  ParticleLineDemo,
  particleLineColorList,
  particleLineDocsDatasets,
} from "@/components/docs/particle-line-demo";
import { PreviewControls } from "@/components/docs/preview-controls/preview-controls";
import { usePreviewControls } from "@/components/docs/preview-controls/preview-controls-context";
import type {
  PreviewControl,
  PreviewValue,
  PreviewValues,
} from "@/components/docs/preview-controls/types";
import { Button } from "@/components/ui/button";

/** Four colours each, cycled left → right along the line and its particles. */
const PALETTES = {
  gold: ["#c8891a", "#ffd45e", "#f2a91f", "#ffe9a3"],
  ice: ["#2b7fff", "#5cc8ff", "#3aa0ff", "#c8f0ff"],
  rose: ["#ff3d7f", "#ff8fb8", "#ff5c9a", "#ffd6e6"],
  teal: ["#13b5a6", "#6fe3d3", "#2fc9b8", "#c9fff6"],
  violet: ["#7c4dff", "#b39dff", "#9575ff", "#e3d9ff"],
  ember: ["#ff4d1a", "#ff9a3d", "#ffcf6b", "#fff1c9"],
  aurora: ["#22d3a6", "#3aa0ff", "#9575ff", "#ff8fb8"],
  silver: ["#7d8594", "#b4bcc9", "#8d95a3", "#d5dbe4"],
} as const;
type PaletteName = keyof typeof PALETTES;

type TransitionChoice = ParticleLineTransitionMode | "off";

/** Knobs the panel exposes; the rest stay on the mode's preset. */
const KNOBS = [
  "duration",
  "stagger",
  "force",
  "chaos",
  "turbulence",
  "heat",
] as const;
type Knob = (typeof KNOBS)[number];

interface DemoValues extends PreviewValues {
  effect: ParticleLineEffect;
  palette: PaletteName;
  transition: TransitionChoice;
  order: ParticleLineTransitionOrder;
  duration: number;
  stagger: number;
  force: number;
  chaos: number;
  turbulence: number;
  heat: number;
  /** Index into `particleLineDocsDatasets` — "New data" steps it. */
  dataset: number;
}

function modePreset(mode: ParticleLineTransitionMode) {
  const preset = PARTICLE_LINE_TRANSITIONS[mode];
  return {
    order: preset.order,
    ...Object.fromEntries(KNOBS.map((knob) => [knob, preset[knob]])),
  } as Pick<DemoValues, "order" | Knob>;
}

const DEFAULTS: DemoValues = {
  effect: "assemble",
  palette: "gold",
  transition: "shatter",
  ...modePreset("shatter"),
  dataset: 0,
};

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const EFFECTS: ParticleLineEffect[] = ["assemble", "comet", "stardust"];

const TRANSITION_OPTIONS = [
  ...(
    Object.keys(PARTICLE_LINE_TRANSITIONS) as ParticleLineTransitionMode[]
  ).map((mode) => ({ value: mode, label: capitalize(mode) })),
  { value: "off", label: "Off (plain morph)" },
];

const ORDER_OPTIONS: { value: ParticleLineTransitionOrder; label: string }[] = [
  { value: "ltr", label: "Left → right" },
  { value: "rtl", label: "Right → left" },
  { value: "center", label: "From the centre" },
  { value: "edges", label: "From the edges" },
  { value: "random", label: "Random" },
];

const PALETTE_OPTIONS = (Object.keys(PALETTES) as PaletteName[]).map(
  (name) => ({ value: name, label: capitalize(name), colors: PALETTES[name] })
);

/** The second (previous-period) line: muted silver, or gold behind silver. */
function tones(palette: PaletteName) {
  const primary = PALETTES[palette];
  const secondary = palette === "silver" ? PALETTES.gold : PALETTES.silver;
  return {
    primary: { colors: primary, stroke: primary[1] },
    secondary: { colors: secondary, stroke: secondary[1] },
  };
}

function controlsFor(values: DemoValues): PreviewControl[] {
  const off = values.transition === "off";
  const slider = (
    key: Knob,
    label: string,
    min: number,
    max: number,
    step: number,
    unit = ""
  ): PreviewControl => ({
    type: "slider",
    key,
    label,
    min,
    max,
    step,
    disabled: off,
    ...(unit ? { format: (v: number) => `${v}${unit}` } : {}),
  });
  return [
    {
      type: "select",
      key: "effect",
      label: "Reveal",
      options: EFFECTS.map((e) => ({ value: e, label: capitalize(e) })),
    },
    {
      type: "select",
      key: "transition",
      label: "Transition",
      options: TRANSITION_OPTIONS,
    },
    {
      type: "color",
      key: "palette",
      label: "Palette",
      options: PALETTE_OPTIONS,
    },
    {
      type: "select",
      key: "order",
      label: "Order",
      options: ORDER_OPTIONS,
      disabled: off,
    },
    slider("duration", "Duration", 400, 4000, 50, "ms"),
    slider("stagger", "Stagger", 0, 1, 0.05),
    slider("force", "Force", 0, 250, 1, "px"),
    slider("chaos", "Chaos", 0, 1, 0.05),
    slider("turbulence", "Turbulence", 0, 30, 1, "px"),
    slider("heat", "Heat", 0, 1.5, 0.05),
  ];
}

/** Knobs (and order) that differ from the chosen mode's preset. */
function transitionOverrides(
  values: DemoValues
): Partial<Pick<DemoValues, "order" | Knob>> {
  if (values.transition === "off") {
    return {};
  }
  const preset = modePreset(values.transition);
  return Object.fromEntries(
    (["order", ...KNOBS] as const)
      .filter((key) => values[key] !== preset[key])
      .map((key) => [key, values[key]])
  );
}

function transitionProp(values: DemoValues): false | ParticleLineTransition {
  if (values.transition === "off") {
    return false;
  }
  return { mode: values.transition, ...transitionOverrides(values) };
}

function transitionSnippet(values: DemoValues): string | null {
  if (values.transition === "off") {
    return "transition={false}";
  }
  const fields = Object.entries({
    mode: values.transition,
    ...transitionOverrides(values),
  });
  if (fields.length === 1 && values.transition === "shatter") {
    return null;
  }
  const body = fields
    .map(([key, v]) => `${key}: ${typeof v === "string" ? `"${v}"` : v}`)
    .join(", ");
  return `transition={{ ${body} }}`;
}

function snippet(values: DemoValues): string {
  const { primary, secondary } = tones(values.palette);
  const transition = transitionSnippet(values);
  const extra = transition ? `\n        ${transition}` : "";
  return `"use client";

import { LineChart } from "@/components/charts/line-chart";
import { ParticleLine } from "@/components/charts/particle-line";
import { ChartTooltip } from "@/components/charts/tooltip";
import { XAxis } from "@/components/charts/x-axis";

const PRIMARY = ${particleLineColorList(primary.colors)};
const SECONDARY = ${particleLineColorList(secondary.colors)};

export function ParticleLineChart({
  data,
}: {
  data: { date: Date; visitors: number; previous: number }[];
}) {
  // Pass new \`data\` to play the transition — no remount, no replayed reveal.
  return (
    <LineChart
      data={data}
      margin={{ top: 28, right: 24, bottom: 36, left: 24 }}
    >
      <ParticleLine
        colors={SECONDARY}
        dataKey="previous"
        density={3}
        effect="${values.effect}"
        spread={110}
        stroke="${secondary.stroke}"
        strokeWidth={1.5}${extra}
      />
      <ParticleLine
        colors={PRIMARY}
        dataKey="visitors"
        effect="${values.effect}"
        stroke="${primary.stroke}"${extra}
      />
      <XAxis />
      <ChartTooltip />
    </LineChart>
  );
}
`;
}

/** Top preview of the particle line docs: the chart side. */
export function ParticleLinePreview() {
  const { values, replay } = usePreviewControls(DEFAULTS);
  const { primary, secondary } = tones(values.palette);
  const data =
    particleLineDocsDatasets[values.dataset % particleLineDocsDatasets.length];
  return (
    <div className="w-full" key={replay}>
      <ParticleLineDemo
        data={data}
        effect={values.effect}
        primary={primary}
        secondary={secondary}
        transition={transitionProp(values)}
      />
    </div>
  );
}

/** Top preview of the particle line docs: the "Customize" side. */
export function ParticleLineControls() {
  const { values, setValue, reset, triggerReplay } =
    usePreviewControls(DEFAULTS);
  // Picking a transition mode loads its preset knobs; Reset keeps the mode.
  const change = (key: string, value: PreviewValue) => {
    setValue(key, value);
    if (key === "transition" && value !== "off") {
      for (const [k, v] of Object.entries(
        modePreset(value as ParticleLineTransitionMode)
      )) {
        setValue(k, v);
      }
    }
  };
  const resetToPreset = () => {
    const mode = values.transition;
    reset();
    if (mode !== DEFAULTS.transition) {
      change("transition", mode);
    }
  };
  const controls = useMemo(() => controlsFor(values), [values]);
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard.writeText(snippet(values)).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1200);
    });
  };

  return (
    <PreviewControls
      actions={
        <>
          <Button onClick={copy} size="xs" variant="ghost">
            <Icon name={copied ? "IconCheckmark1" : "IconClipboard2"} />
            {copied ? "Copied" : "Copy code"}
          </Button>
          <Button onClick={resetToPreset} size="xs" variant="ghost">
            Reset
          </Button>
          <Button onClick={triggerReplay} size="xs" variant="ghost">
            <Icon name="IconArrowRotateClockwise" />
            Replay
          </Button>
          <Button
            onClick={() =>
              setValue(
                "dataset",
                (values.dataset + 1) % particleLineDocsDatasets.length
              )
            }
            size="xs"
            variant="outline"
          >
            New data
          </Button>
        </>
      }
      controls={controls}
      onChange={change}
      values={values}
    />
  );
}

"use client";

import { Icon } from "@bklitui/icons";
import {
  SHADER_REVEAL_EFFECT_PARAMS,
  SHADER_REVEAL_EFFECTS,
  SHADER_REVEAL_PALETTES,
  type ShaderRevealEffect,
  type ShaderRevealFx,
  type ShaderRevealLightProps,
} from "@bklitui/ui/charts";
import { useMemo, useState } from "react";
import { PreviewControls } from "@/components/docs/preview-controls/preview-controls";
import { usePreviewControls } from "@/components/docs/preview-controls/preview-controls-context";
import type {
  PreviewControl,
  PreviewValue,
  PreviewValues,
} from "@/components/docs/preview-controls/types";
import {
  SHADER_CHART_KINDS,
  SHADER_EFFECT_PRESETS,
  type ShaderChartKind,
  ShaderRevealChart,
} from "@/components/effects/shader-reveal-chart";
import { Button } from "@/components/ui/button";

type PaletteChoice = "siri" | "aurora" | "ember" | "series";

const fxKey = (effect: ShaderRevealEffect, key: string) =>
  `fx.${effect}.${key}`;

/** Every effect's params, namespaced so effects never share a value. */
const FX_DEFAULTS = Object.fromEntries(
  SHADER_REVEAL_EFFECTS.flatMap((effect) =>
    SHADER_REVEAL_EFFECT_PARAMS[effect].map((p) => [
      fxKey(effect, p.key),
      p.default,
    ])
  )
) as Record<string, number>;

interface DemoValues extends PreviewValues {
  chart: ShaderChartKind;
  effect: ShaderRevealEffect;
  palette: PaletteChoice;
  intensity: number;
  hover: boolean;
  hoverRadius: number;
}

const DEFAULTS: DemoValues = {
  ...FX_DEFAULTS,
  chart: "area",
  effect: "aurora",
  palette: "siri",
  intensity: 1,
  hover: true,
  hoverRadius: 90,
};

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * The values an effect starts from: its demo preset (electric: ember, 0.45)
 * over the global defaults. Picking an effect, and Reset, land here.
 */
function presetValues(effect: ShaderRevealEffect): Partial<DemoValues> {
  const preset = SHADER_EFFECT_PRESETS[effect];
  const fx = Object.fromEntries(
    Object.entries(preset?.fx ?? {}).map(([k, v]) => [fxKey(effect, k), v])
  );
  return {
    palette: (preset?.palette as PaletteChoice | undefined) ?? DEFAULTS.palette,
    intensity: preset?.intensity ?? DEFAULTS.intensity,
    ...fx,
  };
}

/** Chart types offered in the docs preview (pie lives on /effects). */
const DOCS_CHART_KINDS = SHADER_CHART_KINDS.filter((k) => k.value !== "pie");

const PALETTE_OPTIONS = [
  ...Object.entries(SHADER_REVEAL_PALETTES).map(([value, colors]) => ({
    value,
    label: capitalize(value),
    colors,
  })),
  {
    value: "series",
    label: "Series",
    colors: ["var(--chart-1)", "var(--chart-line-secondary)"],
  },
];

const UNIT_SUFFIX: Record<string, string> = { px: "px", x: "×", hz: "/s" };

function controlsFor(values: DemoValues): PreviewControl[] {
  const effect = values.effect;
  const fxControls: PreviewControl[] = SHADER_REVEAL_EFFECT_PARAMS[effect].map(
    (p) => {
      const digits = Math.min(3, Math.max(0, Math.ceil(-Math.log10(p.step))));
      const suffix = p.unit ? (UNIT_SUFFIX[p.unit] ?? "") : "";
      return {
        type: "slider",
        key: fxKey(effect, p.key),
        label: p.label,
        min: p.min,
        max: p.max,
        step: p.step,
        format: (v: number) => `${v.toFixed(digits)}${suffix}`,
      };
    }
  );
  return [
    { type: "select", key: "chart", label: "Chart", options: DOCS_CHART_KINDS },
    {
      type: "select",
      key: "effect",
      label: "Effect",
      options: SHADER_REVEAL_EFFECTS.map((e) => ({
        value: e,
        label: capitalize(e),
      })),
    },
    {
      type: "color",
      key: "palette",
      label: "Palette",
      options: PALETTE_OPTIONS,
    },
    {
      type: "slider",
      key: "intensity",
      label: "Intensity",
      min: 0.2,
      max: 2.5,
      step: 0.05,
    },
    { type: "toggle", key: "hover", label: "Wake on hover" },
    {
      type: "slider",
      key: "hoverRadius",
      label: "Hover radius",
      min: 30,
      max: 220,
      step: 1,
      format: (v) => `${v}px`,
      disabled: !values.hover,
    },
    ...fxControls,
  ];
}

/** `fx` entries for the current effect that differ from its defaults. */
function changedFx(values: DemoValues): ShaderRevealFx | undefined {
  const entries = SHADER_REVEAL_EFFECT_PARAMS[values.effect]
    .map((p) => [p.key, Number(values[fxKey(values.effect, p.key)])] as const)
    .filter(([key, v]) => v !== FX_DEFAULTS[fxKey(values.effect, key)]);
  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}

function lightProps(values: DemoValues): ShaderRevealLightProps {
  return {
    effect: values.effect,
    palette: values.palette,
    intensity: values.intensity,
    hover: values.hover,
    hoverRadius: values.hoverRadius,
    fx: changedFx(values),
  };
}

const CHART_SNIPPETS: Record<
  ShaderChartKind,
  { imports: string[]; open: string; body: string[]; close: string }
> = {
  area: {
    imports: ["AreaChart", "Area", "Grid", "XAxis", "ChartTooltip"],
    open: "<AreaChart data={data}>",
    body: [
      "<Grid horizontal />",
      '<Area dataKey="desktop" />',
      "<XAxis />",
      "<ChartTooltip />",
    ],
    close: "</AreaChart>",
  },
  line: {
    imports: ["LineChart", "Line", "Grid", "XAxis", "ChartTooltip"],
    open: "<LineChart data={data}>",
    body: [
      "<Grid horizontal />",
      '<Line dataKey="desktop" />',
      "<XAxis />",
      "<ChartTooltip />",
    ],
    close: "</LineChart>",
  },
  bar: {
    imports: ["BarChart", "Bar", "Grid", "BarXAxis", "ChartTooltip"],
    open: '<BarChart data={data} xDataKey="month">',
    body: [
      "<Grid horizontal />",
      '<Bar dataKey="desktop" />',
      "<BarXAxis />",
      "<ChartTooltip />",
    ],
    close: "</BarChart>",
  },
  pie: {
    imports: ["PieChart", "PieSlice"],
    open: "<PieChart data={data}>",
    body: ["{data.map((d, i) => <PieSlice index={i} key={d.label} />)}"],
    close: "</PieChart>",
  },
  donut: {
    imports: ["PieChart", "PieSlice"],
    open: "<PieChart data={data} innerRadius={86}>",
    body: ["{data.map((d, i) => <PieSlice index={i} key={d.label} />)}"],
    close: "</PieChart>",
  },
  radar: {
    imports: [
      "RadarChart",
      "RadarGrid",
      "RadarAxis",
      "RadarLabels",
      "RadarArea",
    ],
    open: "<RadarChart data={data} metrics={metrics}>",
    body: [
      "<RadarGrid />",
      "<RadarAxis />",
      "<RadarLabels />",
      "{data.map((d, i) => <RadarArea index={i} key={d.label} />)}",
    ],
    close: "</RadarChart>",
  },
};

/** Usage code for the current values (only props that differ from the defaults). */
function shaderRevealSnippet(values: DemoValues) {
  const kind = values.chart;
  const sweep = kind === "area" || kind === "line";
  const plugin = sweep ? "ChartShaderReveal" : "ShaderReveal";
  const light = lightProps(values);
  const attrs: string[] = [];
  if (light.effect !== "aurora") {
    attrs.push(`effect="${light.effect}"`);
  }
  if (light.palette !== "siri") {
    attrs.push(`palette="${light.palette}"`);
  }
  if (light.intensity !== 1) {
    attrs.push(`intensity={${light.intensity}}`);
  }
  if (light.hover === false) {
    attrs.push("hover={false}");
  } else if (light.hoverRadius !== 90) {
    attrs.push(`hoverRadius={${light.hoverRadius}}`);
  }
  if (light.fx) {
    const body = Object.entries(light.fx)
      .map(([k, v]) => `${k}: ${v}`)
      .join(", ");
    attrs.push(`fx={{ ${body} }}`);
  }
  if (kind === "line") {
    attrs.push("fill={false}");
  }
  const pluginLines =
    attrs.length > 2
      ? [`<${plugin}`, ...attrs.map((a) => `  ${a}`), "/>"]
      : [`<${plugin}${attrs.map((a) => ` ${a}`).join("")} />`];
  const chart = CHART_SNIPPETS[kind];
  const capture = light.effect === "glitch";
  const imports = [
    ...chart.imports,
    plugin,
    ...(capture ? ["ShaderStage"] : []),
  ];
  const inner = [
    chart.open,
    ...[...chart.body, ...pluginLines].map((l) => `  ${l}`),
    chart.close,
  ];
  const tree = capture
    ? ["<ShaderStage>", ...inner.map((l) => `  ${l}`), "</ShaderStage>"]
    : inner;
  return `import {\n${imports.map((i) => `  ${i},`).join("\n")}\n} from "@bklitui/ui/charts";\n\n${tree.join("\n")}\n`;
}

/** Top preview of the shader reveal docs: the chart side. */
export function ShaderRevealDemo() {
  const { values, replay } = usePreviewControls(DEFAULTS);
  return (
    <div className="flex w-full items-center justify-center">
      <ShaderRevealChart
        kind={values.chart}
        light={lightProps(values)}
        replayKey={`${replay}-${values.effect}-${values.palette}`}
      />
    </div>
  );
}

/** Top preview of the shader reveal docs: the "Customize" side. */
export function ShaderRevealControls() {
  const { values, setValue, reset, triggerReplay } =
    usePreviewControls(DEFAULTS);
  // Picking an effect applies its preset; Reset keeps the effect and returns
  // to that preset (electric → ember, intensity 0.45).
  const change = (key: string, value: PreviewValue) => {
    setValue(key, value);
    if (key === "effect") {
      for (const [k, v] of Object.entries(
        presetValues(value as ShaderRevealEffect)
      )) {
        if (v !== undefined) {
          setValue(k, v);
        }
      }
    }
  };
  const resetToPreset = () => {
    const effect = values.effect;
    reset();
    if (effect !== DEFAULTS.effect) {
      change("effect", effect);
    }
  };
  const controls = useMemo(() => controlsFor(values), [values]);
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard.writeText(shaderRevealSnippet(values)).then(() => {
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
          <Button onClick={triggerReplay} size="xs" variant="outline">
            <Icon name="IconArrowRotateClockwise" />
            Replay
          </Button>
        </>
      }
      controls={controls}
      onChange={change}
      values={values}
    />
  );
}

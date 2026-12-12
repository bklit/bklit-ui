"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  BarXAxis,
  type ChartStatus,
  ChartTooltip,
  DitherPattern,
  Grid,
  Line,
  LineChart,
  PieChart,
  PieSlice,
  RadarArea,
  RadarAxis,
  RadarChart,
  RadarGrid,
  RadarLabels,
  SHADER_REVEAL_DEFAULTS,
  type ShaderRevealFx,
  type ShaderRevealLightProps,
  type ShaderRevealMode,
  ShaderStage,
  supportsHtmlInCanvas,
  XAxis,
} from "@bklitui/ui/charts";
// Lab-only entry: the components also take the experimental effects
// (smoke, particles), which are not in the public API yet.
import {
  ALL_EFFECT_PARAMS,
  type AnyShaderRevealEffect,
  ChartShaderReveal,
  effectDefaults,
  resolveShaderMode,
  ShaderReveal,
} from "@bklitui/ui/charts/shader-reveal/unstable";
import { useTheme } from "next-themes";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { PillPicker } from "../regression/lab-controls";

type PaletteChoice = "siri" | "aurora" | "ember" | "series";
type ChartKind = "area" | "line" | "bar" | "donut" | "pie" | "radar";
type BlendChoice = "auto" | "plus-lighter" | "screen" | "normal";

interface Knobs {
  intensity: number;
  band: number;
  trail: number;
  wobble: number;
  wash: number;
  linger: number;
  halftone: number;
  hoverRadius: number;
  distort: number;
}

const DEFAULT_KNOBS: Knobs = {
  intensity: 1,
  band: 28,
  trail: 160,
  wobble: 36,
  wash: 0.5,
  linger: 700,
  halftone: 0,
  hoverRadius: 90,
  distort: 1,
};

const EFFECT_OPTIONS: { value: AnyShaderRevealEffect; label: string }[] = [
  { value: "aurora", label: "Aurora" },
  { value: "strings", label: "Strings" },
  { value: "electric", label: "Electric" },
  { value: "glitch", label: "Glitch" },
  { value: "matrix", label: "Matrix" },
  { value: "smoke", label: "Smoke" },
  { value: "particles", label: "Particles" },
];

/** Plugin props that differ from the defaults, as JSX attributes. */
function propsToJsx(
  props: ShaderRevealLightProps<AnyShaderRevealEffect>,
  extra: Record<string, unknown>
) {
  const defaults = SHADER_REVEAL_DEFAULTS as Record<string, unknown>;
  return Object.entries({ ...props, ...extra })
    .filter(([k, v]) => v !== undefined && defaults[k] !== v)
    .map(([k, v]) => {
      if (typeof v === "string") {
        return `${k}="${v}"`;
      }
      if (typeof v === "object" && v !== null) {
        const body = Object.entries(v)
          .map(([fk, fv]) => `${fk}: ${fv}`)
          .join(", ");
        return `${k}={{ ${body} }}`;
      }
      return `${k}={${v}}`;
    });
}

function jsxTag(name: string, attrs: string[], indent: string) {
  if (attrs.length === 0) {
    return `${indent}<${name} />`;
  }
  const inner = attrs.map((a) => `${indent}  ${a}`).join("\n");
  return `${indent}<${name}\n${inner}\n${indent}/>`;
}

/** The chart snippet, wrapped in a `<ShaderStage>` when capture is on. */
function buildExampleCode(
  args: Parameters<typeof buildChartCode>[0] & { capture: boolean }
) {
  const raw = buildChartCode(args);
  if (!args.capture) {
    return raw;
  }
  const split = raw.indexOf("\n\n");
  const head = raw
    .slice(0, split)
    .replace(
      ' } from "@bklitui/ui/charts"',
      ', ShaderStage } from "@bklitui/ui/charts"'
    );
  const body = raw
    .slice(split + 2)
    .split("\n")
    .map((line) => (line ? `  ${line}` : line))
    .join("\n");
  return `${head}\n\n<ShaderStage>\n${body}\n</ShaderStage>`;
}

// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: one template per lab chart type
function buildChartCode({
  chartKind,
  lightProps,
  dither,
  twoSeries,
  stacked,
}: {
  chartKind: ChartKind;
  lightProps: ShaderRevealLightProps<AnyShaderRevealEffect>;
  dither: boolean;
  twoSeries: boolean;
  stacked: boolean;
}) {
  const d = dither ? " dither" : "";
  const sweep = chartKind === "area" || chartKind === "line";
  const pluginName = sweep ? "ChartShaderReveal" : "ShaderReveal";
  const pluginExtra: Record<string, unknown> = {};
  if (chartKind === "line") {
    pluginExtra.fill = false;
  }
  if (chartKind === "area" && dither) {
    pluginExtra.shape = "dom";
  }
  const plugin = jsxTag(pluginName, propsToJsx(lightProps, pluginExtra), "  ");
  const imports = (chartImports: string[]) =>
    `import { ${[...chartImports, pluginName].join(", ")} } from "@bklitui/ui/charts";\n\n`;

  switch (chartKind) {
    case "line":
      return `${imports(["LineChart", "Line", "Grid", "XAxis", "ChartTooltip"])}<LineChart data={data}>
  <Grid horizontal />
  <Line dataKey="desktop" />${twoSeries ? '\n  <Line dataKey="mobile" stroke="var(--chart-line-secondary)" />' : ""}
  <XAxis />
  <ChartTooltip />
${plugin}
</LineChart>`;
    case "bar":
      return `${imports(["BarChart", "Bar", "Grid", "BarXAxis", "ChartTooltip"])}<BarChart data={data} xDataKey="month"${stacked ? " stacked" : ""}>
  <Grid horizontal />
  <Bar dataKey="desktop"${d} />${twoSeries ? `\n  <Bar dataKey="mobile" fill="var(--chart-line-secondary)"${d} />` : ""}
  <BarXAxis />
  <ChartTooltip />
${plugin}
</BarChart>`;
    case "pie":
    case "donut": {
      const inner = chartKind === "donut" ? " innerRadius={70}" : "";
      const pattern = dither
        ? `  <DitherPattern id="pie-dither" kind="radial" colors={colors} />\n`
        : "";
      // A template placeholder in the *output* code: build it from parts.
      const slot = ["$", "{i}"].join("");
      const fill = dither ? ` fill={\`url(#pie-dither-${slot})\`}` : "";
      return `${imports(dither ? ["PieChart", "PieSlice", "DitherPattern"] : ["PieChart", "PieSlice"])}<PieChart data={data}${inner}>
${pattern}  {data.map((item, i) => (
    <PieSlice index={i} key={item.label}${fill} />
  ))}
${plugin}
</PieChart>`;
    }
    case "radar":
      return `${imports(["RadarChart", "RadarGrid", "RadarAxis", "RadarLabels", "RadarArea"])}<RadarChart data={data} metrics={metrics}>
  <RadarGrid />
  <RadarAxis />
  <RadarLabels />
  {data.map((item, i) => (
    <RadarArea index={i} key={item.label} />
  ))}
${plugin}
</RadarChart>`;
    default:
      return `${imports(["AreaChart", "Area", "Grid", "XAxis", "ChartTooltip"])}<AreaChart data={data}${stacked ? " stacked" : ""}>
  <Grid horizontal />
  <Area dataKey="desktop"${d} />${twoSeries ? `\n  <Area dataKey="mobile" fill="var(--chart-line-secondary)"${d} />` : ""}
  <XAxis />
  <ChartTooltip />
${plugin}
</AreaChart>`;
  }
}

const CHART_KINDS: { value: ChartKind; label: string }[] = [
  { value: "area", label: "Area" },
  { value: "line", label: "Line" },
  { value: "bar", label: "Bar" },
  { value: "donut", label: "Donut" },
  { value: "pie", label: "Pie" },
  { value: "radar", label: "Radar" },
];

/** Deterministic 0–1 noise from a seed — enough for lab data. */
function seeded(seed: number) {
  let n = seed;
  return () => {
    n += 1;
    const v = Math.sin(n * 12.9898 + seed * 78.233) * 43_758.5453;
    return v - Math.floor(v);
  };
}

function makeSeries(seed: number, points = 48) {
  const rand = seeded(seed);
  const start = new Date(2026, 0, 1).getTime();
  let a = 120;
  let b = 70;
  return Array.from({ length: points }, (_, i) => {
    a = Math.max(20, a + (rand() - 0.45) * 22);
    b = Math.max(10, b + (rand() - 0.47) * 16);
    return {
      date: new Date(start + i * 86_400_000 * 7),
      desktop: Math.round(a),
      mobile: Math.round(b),
    };
  });
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug"];

function makeBars(seed: number) {
  const rand = seeded(seed + 101);
  return MONTHS.map((month) => ({
    month,
    desktop: Math.round(40 + rand() * 160),
    mobile: Math.round(20 + rand() * 120),
  }));
}

function makePie(seed: number) {
  const rand = seeded(seed + 202);
  return ["Direct", "Search", "Social", "Email", "Referral"].map((label) => ({
    label,
    value: Math.round(20 + rand() * 80),
  }));
}

const PIE_DITHER_COLORS = [1, 2, 3, 4, 5].map((i) => `var(--chart-${i})`);

const RADAR_METRICS = [
  { key: "speed", label: "Speed" },
  { key: "power", label: "Power" },
  { key: "range", label: "Range" },
  { key: "comfort", label: "Comfort" },
  { key: "safety", label: "Safety" },
  { key: "value", label: "Value" },
];

function makeRadar(seed: number) {
  const rand = seeded(seed + 303);
  const series = (label: string) => ({
    label,
    values: Object.fromEntries(
      RADAR_METRICS.map((m) => [m.key, Math.round(35 + rand() * 60)])
    ),
  });
  return [series("Model A"), series("Model B")];
}

function SliderRow({
  label,
  value,
  min,
  max,
  step,
  format = (v) => String(v),
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format?: (v: number) => string;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between text-xs">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-mono tabular-nums">{format(value)}</span>
      </div>
      <Slider
        max={max}
        min={min}
        onValueChange={(v) => onChange(Array.isArray(v) ? (v[0] ?? min) : v)}
        step={step}
        value={value}
      />
    </div>
  );
}

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 text-xs">
      <span className="text-muted-foreground">{label}</span>
      <Switch aria-label={label} checked={checked} onCheckedChange={onChange} />
    </div>
  );
}

function Group({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 border-b pb-4 last:border-b-0 last:pb-0">
      <h3 className="font-mono text-[11px] text-muted-foreground uppercase tracking-widest">
        {title}
      </h3>
      {children}
    </div>
  );
}

const px = (v: number) => `${Math.round(v)}px`;
const ms = (v: number) => `${Math.round(v)}ms`;
const x2 = (v: number) => v.toFixed(2);

function formatParam(v: number, unit: string | undefined, step: number) {
  // Decimal places from the slider step: 1 → 0, 0.1 → 1, 0.01 → 2, 0.005 → 3.
  const digits = Math.min(3, Math.max(0, Math.ceil(-Math.log10(step))));
  const n = v.toFixed(digits);
  if (unit === "px") {
    return `${n}px`;
  }
  if (unit === "x") {
    return `${n}×`;
  }
  if (unit === "hz") {
    return `${n}/s`;
  }
  return n;
}

/** Only the settings that differ from the effect's defaults (for code + props). */
function changedFx(
  effect: AnyShaderRevealEffect,
  settings: ShaderRevealFx | undefined
): ShaderRevealFx | undefined {
  if (!settings) {
    return undefined;
  }
  const defaults = effectDefaults(effect);
  const changed = Object.fromEntries(
    Object.entries(settings).filter(
      ([k, v]) => v !== undefined && v !== defaults[k]
    )
  );
  return Object.keys(changed).length > 0 ? changed : undefined;
}
const halftoneLabel = (v: number) => (v === 0 ? "off" : `${Math.round(v)}px`);

// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: the lab page holds every control's state
export function ShaderRevealLabClient() {
  const { resolvedTheme } = useTheme();
  // The theme is only known on the client; read it after mount so SSR matches.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const dark = mounted && resolvedTheme === "dark";
  const [knobs, setKnobs] = useState<Knobs>(DEFAULT_KNOBS);
  const [palette, setPalette] = useState<PaletteChoice>("siri");
  const [blendChoice, setBlendChoice] = useState<BlendChoice>("auto");
  const [enabled, setEnabled] = useState(true);
  const [hover, setHover] = useState(true);
  const [mode, setMode] = useState<ShaderRevealMode>("auto");
  const [affect, setAffect] = useState({
    grid: false,
    background: false,
    crosshair: false,
  });
  const setAffectKey = (key: keyof typeof affect) => (v: boolean) =>
    setAffect((a) => ({ ...a, [key]: v }));
  const [canCapture, setCanCapture] = useState(false);
  useEffect(() => setCanCapture(supportsHtmlInCanvas()), []);
  const [effect, setEffect] = useState<AnyShaderRevealEffect>("aurora");
  const [fxByEffect, setFxByEffect] = useState<
    Partial<Record<AnyShaderRevealEffect, ShaderRevealFx>>
  >({});
  const [copied, setCopied] = useState(false);
  const [twoSeries, setTwoSeries] = useState(false);
  const [stacked, setStacked] = useState(false);
  const [dither, setDither] = useState(false);
  const [chartKind, setChartKind] = useState<ChartKind>("area");
  const [duration, setDuration] = useState(1100);
  const [seed, setSeed] = useState(7);
  const [replay, setReplay] = useState(0);
  const [pulse, setPulse] = useState<ChartStatus>("ready");

  const series = useMemo(() => makeSeries(seed), [seed]);
  const bars = useMemo(() => makeBars(seed), [seed]);
  const pie = useMemo(() => makePie(seed), [seed]);
  const radar = useMemo(() => makeRadar(seed), [seed]);
  const set =
    <K extends keyof Knobs>(key: K) =>
    (v: number) =>
      setKnobs((k) => ({ ...k, [key]: v }));

  // "Load → ready": a short loading spell, then the chart's own reveal.
  useEffect(() => {
    if (pulse !== "loading") {
      return;
    }
    const id = window.setTimeout(() => setPulse("ready"), 1400);
    return () => window.clearTimeout(id);
  }, [pulse]);

  const status: ChartStatus = pulse;

  const autoBlend = dark ? "plus-lighter" : "normal";
  const blend = blendChoice === "auto" ? autoBlend : blendChoice;

  const isCartesianSweep = chartKind === "area" || chartKind === "line";
  // Same policy the plugins apply: capture only when the effect moves pixels.
  const resolvedMode = resolveShaderMode({
    mode,
    effect,
    distort: knobs.distort,
  });
  const lightProps: ShaderRevealLightProps<AnyShaderRevealEffect> = {
    ...knobs,
    effect,
    fx: changedFx(effect, fxByEffect[effect]),
    palette,
    blend,
    hover,
    mode,
    // Only the parts switched on (default: marks only), so the code stays short.
    affect: Object.values(affect).some(Boolean)
      ? Object.fromEntries(Object.entries(affect).filter(([, on]) => on))
      : undefined,
  };
  const key = `${chartKind}-${replay}-${twoSeries}-${stacked}-${dither}`;
  const canDither =
    chartKind === "area" ||
    chartKind === "bar" ||
    chartKind === "pie" ||
    chartKind === "donut";
  const useDither = dither && canDither;

  const genericPlugin = enabled ? <ShaderReveal {...lightProps} /> : null;

  // biome-ignore lint/complexity/noExcessiveCognitiveComplexity: one switch over lab chart types
  const renderChart = () => {
    switch (chartKind) {
      case "line":
        return (
          <LineChart
            animationDuration={duration}
            data={series}
            key={key}
            status={status}
          >
            <Grid horizontal />
            <Line dataKey="desktop" />
            {twoSeries ? (
              <Line dataKey="mobile" stroke="var(--chart-line-secondary)" />
            ) : null}
            <XAxis />
            <ChartTooltip />
            {enabled ? (
              <ChartShaderReveal {...lightProps} fill={false} />
            ) : null}
          </LineChart>
        );
      case "bar":
        return (
          <BarChart
            animationDuration={duration}
            data={bars}
            key={key}
            stacked={stacked}
            status={status}
            xDataKey="month"
          >
            <Grid horizontal />
            <Bar dataKey="desktop" dither={useDither} />
            {twoSeries ? (
              <Bar
                dataKey="mobile"
                dither={useDither}
                fill="var(--chart-line-secondary)"
              />
            ) : null}
            <BarXAxis />
            <ChartTooltip />
            {genericPlugin}
          </BarChart>
        );
      case "donut":
      case "pie":
        return (
          <div className="mx-auto w-full max-w-[360px]">
            <PieChart
              data={pie}
              innerRadius={chartKind === "donut" ? 70 : 0}
              key={key}
            >
              {useDither ? (
                <DitherPattern
                  colors={PIE_DITHER_COLORS}
                  id="lab-pie-dither"
                  kind="radial"
                />
              ) : null}
              {pie.map((item, index) => (
                <PieSlice
                  fill={useDither ? `url(#lab-pie-dither-${index})` : undefined}
                  index={index}
                  key={item.label}
                />
              ))}
              {genericPlugin}
            </PieChart>
          </div>
        );
      case "radar":
        return (
          <div className="mx-auto w-full max-w-[420px]">
            <RadarChart data={radar} key={key} metrics={RADAR_METRICS}>
              <RadarGrid />
              <RadarAxis />
              <RadarLabels fontSize={10} offset={16} />
              {radar.map((item, index) => (
                <RadarArea index={index} key={item.label} />
              ))}
              {genericPlugin}
            </RadarChart>
          </div>
        );
      default:
        return (
          <AreaChart
            animationDuration={duration}
            data={series}
            key={key}
            stacked={stacked}
            status={status}
          >
            <Grid horizontal />
            <Area
              dataKey="desktop"
              dither={useDither}
              fadeBottom={100}
              fillOpacity={0.18}
            />
            {twoSeries ? (
              <Area
                dataKey="mobile"
                dither={useDither}
                fadeBottom={100}
                fill="var(--chart-line-secondary)"
                fillOpacity={0.18}
              />
            ) : null}
            <XAxis />
            <ChartTooltip />
            {enabled ? (
              <ChartShaderReveal
                {...lightProps}
                shape={useDither ? "dom" : "series"}
              />
            ) : null}
          </AreaChart>
        );
    }
  };

  const hasLoadingState = isCartesianSweep || chartKind === "bar";
  const code = buildExampleCode({
    chartKind,
    lightProps,
    dither: useDither,
    twoSeries: twoSeries && hasLoadingState,
    stacked: stacked && (chartKind === "area" || chartKind === "bar"),
    capture: resolvedMode === "capture" && enabled,
  });

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_300px]">
      <div className="flex flex-col gap-6">
        <header className="flex flex-col gap-1">
          <h1 className="font-medium text-2xl">Shader reveal</h1>
          <p className="max-w-2xl text-muted-foreground text-sm">
            A WebGL light that follows each chart&apos;s own reveal. Area and
            line ride the clip sweep exactly (
            <code className="font-mono text-xs">
              &lt;ChartShaderReveal /&gt;
            </code>
            ); bar, pie and radar use{" "}
            <code className="font-mono text-xs">&lt;ShaderReveal /&gt;</code>,
            which watches the live SVG and lights whatever has just appeared.
          </p>
        </header>

        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={() => setReplay((r) => r + 1)} size="sm">
            Replay
          </Button>
          <Button
            onClick={() => {
              setSeed((s) => s + 1);
              setReplay((r) => r + 1);
            }}
            size="sm"
            variant="outline"
          >
            New data
          </Button>
          {hasLoadingState ? (
            <Button
              disabled={pulse === "loading"}
              onClick={() => setPulse("loading")}
              size="sm"
              variant="outline"
            >
              Load → ready
            </Button>
          ) : null}
        </div>

        <div
          className={cn(
            "rounded-xl border p-6",
            dark ? "bg-black" : "bg-background"
          )}
        >
          <ShaderStage
            disabled={!(resolvedMode === "capture" && enabled)}
            key={key}
          >
            {renderChart()}
          </ShaderStage>
        </div>

        <figure className="flex flex-col gap-2">
          <figcaption className="flex items-center justify-between text-muted-foreground text-xs">
            <span>Usage</span>
            <Button
              onClick={() => {
                navigator.clipboard.writeText(code).then(() => {
                  setCopied(true);
                  window.setTimeout(() => setCopied(false), 1200);
                });
              }}
              size="xs"
              variant="outline"
            >
              {copied ? "Copied" : "Copy"}
            </Button>
          </figcaption>
          <pre className="overflow-x-auto rounded-lg border bg-muted/30 p-4 font-mono text-xs leading-relaxed">
            {code}
          </pre>
        </figure>
      </div>

      <aside className="flex flex-col gap-4 rounded-xl border p-4">
        <Group title="Chart">
          <PillPicker
            label="Type"
            onChange={setChartKind}
            options={CHART_KINDS}
            value={chartKind}
          />
          {hasLoadingState ? (
            <>
              <SliderRow
                format={ms}
                label="Reveal duration (chart)"
                max={4000}
                min={300}
                onChange={setDuration}
                step={50}
                value={duration}
              />
              <ToggleRow
                checked={twoSeries}
                label="Two series"
                onChange={setTwoSeries}
              />
            </>
          ) : null}
          {chartKind === "area" || chartKind === "bar" ? (
            <ToggleRow
              checked={stacked}
              label="Stacked"
              onChange={setStacked}
            />
          ) : null}
        </Group>

        <Group title="Dither">
          {canDither ? (
            <ToggleRow
              checked={dither}
              label="Dithered fill"
              onChange={setDither}
            />
          ) : (
            <p className="text-muted-foreground text-xs">
              Area, bar, pie and donut only.
            </p>
          )}
        </Group>

        <Group title="Plugin">
          <ToggleRow checked={enabled} label="Enabled" onChange={setEnabled} />
          <PillPicker
            label="Effect"
            onChange={setEffect}
            options={EFFECT_OPTIONS}
            value={effect}
          />
          <PillPicker
            label="Palette"
            onChange={setPalette}
            options={[
              { value: "siri", label: "Siri" },
              { value: "aurora", label: "Aurora" },
              { value: "ember", label: "Ember" },
              { value: "series", label: "Series" },
            ]}
            value={palette}
          />
          <PillPicker
            label="Blend"
            onChange={setBlendChoice}
            options={[
              { value: "auto", label: "Auto" },
              { value: "plus-lighter", label: "Add" },
              { value: "screen", label: "Screen" },
              { value: "normal", label: "Normal" },
            ]}
            value={blendChoice}
          />
        </Group>

        <Group
          title={`${EFFECT_OPTIONS.find((o) => o.value === effect)?.label ?? effect} settings`}
        >
          {ALL_EFFECT_PARAMS[effect].map((param) => (
            <SliderRow
              format={(v) => formatParam(v, param.unit, param.step)}
              key={param.key}
              label={param.label}
              max={param.max}
              min={param.min}
              onChange={(v) =>
                setFxByEffect((all) => ({
                  ...all,
                  [effect]: { ...all[effect], [param.key]: v },
                }))
              }
              step={param.step}
              value={fxByEffect[effect]?.[param.key] ?? param.default}
            />
          ))}
          <Button
            onClick={() =>
              setFxByEffect((all) => ({ ...all, [effect]: undefined }))
            }
            size="xs"
            variant="outline"
          >
            Reset {effect}
          </Button>
        </Group>

        <Group title="Light">
          <SliderRow
            format={x2}
            label="Intensity"
            max={2.5}
            min={0}
            onChange={set("intensity")}
            step={0.05}
            value={knobs.intensity}
          />
          <SliderRow
            format={px}
            label="Wavefront width"
            max={120}
            min={4}
            onChange={set("band")}
            step={1}
            value={knobs.band}
          />
          <SliderRow
            format={px}
            label="Afterglow length"
            max={600}
            min={10}
            onChange={set("trail")}
            step={5}
            value={knobs.trail}
          />
          <SliderRow
            format={px}
            label="Front bend"
            max={120}
            min={0}
            onChange={set("wobble")}
            step={1}
            value={knobs.wobble}
          />
          <SliderRow
            format={x2}
            label="Fill wash"
            max={2}
            min={0}
            onChange={set("wash")}
            step={0.05}
            value={knobs.wash}
          />
          <SliderRow
            format={ms}
            label="Linger"
            max={3000}
            min={0}
            onChange={set("linger")}
            step={50}
            value={knobs.linger}
          />
        </Group>

        <Group title="Interaction">
          <ToggleRow
            checked={hover}
            label="Wake on hover"
            onChange={setHover}
          />
          <SliderRow
            format={(v) => `${v}px`}
            label="Hover radius"
            max={240}
            min={20}
            onChange={set("hoverRadius")}
            step={5}
            value={knobs.hoverRadius}
          />
          <PillPicker
            label="Mode"
            onChange={setMode}
            options={[
              { value: "auto", label: "Auto" },
              { value: "overlay", label: "Overlay" },
              { value: "capture", label: "Capture" },
            ]}
            value={mode}
          />
          <p className="text-muted-foreground text-xs">
            Resolved:{" "}
            <span className="font-mono text-foreground">
              {resolvedMode === "capture" && !canCapture
                ? "overlay (no html-in-canvas)"
                : resolvedMode}
            </span>
            {resolvedMode === "capture"
              ? " — the chart is drawn into the shader so its pixels can move."
              : " — light over the live, vector-sharp chart."}
          </p>
          <SliderRow
            label="Distort"
            max={2}
            min={0}
            onChange={set("distort")}
            step={0.05}
            value={knobs.distort}
          />
          <ToggleRow
            checked={affect.grid}
            label="Affect grid"
            onChange={setAffectKey("grid")}
          />
          <ToggleRow
            checked={affect.background}
            label="Affect background (capture)"
            onChange={setAffectKey("background")}
          />
          <ToggleRow
            checked={affect.crosshair}
            label="Affect crosshair"
            onChange={setAffectKey("crosshair")}
          />
          <p className="text-muted-foreground text-xs">
            {canCapture
              ? "html-in-canvas is available: capture mode can bend the chart's own pixels."
              : "This browser has no html-in-canvas (Chrome 157+ with the flag), so every mode is overlay."}
          </p>
        </Group>

        <Group title="Filter">
          <SliderRow
            format={halftoneLabel}
            label="Halftone dots"
            max={16}
            min={0}
            onChange={set("halftone")}
            step={1}
            value={knobs.halftone}
          />
          <Button
            onClick={() => setKnobs(DEFAULT_KNOBS)}
            size="xs"
            variant="outline"
          >
            Reset light
          </Button>
        </Group>
      </aside>
    </div>
  );
}

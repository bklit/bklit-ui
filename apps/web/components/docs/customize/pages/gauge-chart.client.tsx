"use client";

import {
  Gauge,
  type GaugeArcStyle,
  type GaugeNeedleVariant,
} from "@bklitui/ui/charts";
import { useCustomize } from "@/components/docs/customize/customize-context";
import { CustomizePanel } from "@/components/docs/customize/customize-panel";
import { jsx, prop, snippet } from "@/components/docs/customize/snippet";
import type {
  CustomizeControl,
  CustomizeValue,
} from "@/components/docs/customize/types";

const DEFAULTS = {
  value: 66,
  gaugeLinear: false,
  arcStyle: "notches",
  activeFill: "var(--chart-1)",
  useGradient: false,
  inactiveFillOpacity: 0.4,
  totalNotches: 40,
  spacing: 25,
  notchLengthPercent: 100,
  notchCornerRadius: 0,
  uniformWidth: false,
  startAngle: 135,
  endAngle: 405,
  needle: "none",
  ruler: false,
  gaugeShowLabel: true,
};

type Values = typeof DEFAULTS;

const FORMAT = {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
} as const;

/** Gauge's own `activeFill` default (theme fill) — omitted from the code. */
const DEFAULT_ACTIVE_FILL = "var(--chart-1)";

function gaugeProps(values: Values) {
  const linear = values.gaugeLinear;
  const arcStyle = linear ? "notches" : values.arcStyle;
  const notches = arcStyle === "notches";
  return {
    linear,
    arcStyle,
    notches,
    // A custom fill wins over the gradient, so drop it while the gradient is on.
    activeFill:
      values.useGradient || values.activeFill === DEFAULT_ACTIVE_FILL
        ? undefined
        : values.activeFill,
    needle:
      linear || values.needle === "none"
        ? undefined
        : (values.needle as GaugeNeedleVariant),
    ruler: !linear && values.ruler,
  };
}

export function GaugeChartCustomizePreview() {
  const { values, replay } = useCustomize(DEFAULTS);
  const p = gaugeProps(values);
  const label = values.gaugeShowLabel;
  return (
    <div className="mx-auto w-full min-w-[300px] max-w-lg py-4" key={replay}>
      <Gauge
        activeFill={p.activeFill}
        arcStyle={p.arcStyle as GaugeArcStyle}
        centerValue={label ? 428_000 : undefined}
        defaultLabel={label ? "ARR run rate" : undefined}
        endAngle={values.endAngle}
        formatOptions={FORMAT}
        inactiveFillOpacity={values.inactiveFillOpacity}
        needle={p.needle}
        notchCornerRadius={values.notchCornerRadius}
        notchLengthPercent={values.notchLengthPercent}
        orientation={p.linear ? "linear" : "arc"}
        ruler={p.ruler}
        spacing={values.spacing}
        startAngle={values.startAngle}
        totalNotches={values.totalNotches}
        uniformWidth={values.uniformWidth}
        useGradient={values.useGradient}
        value={values.value}
      />
    </div>
  );
}

function gaugeSnippet(values: Values) {
  const p = gaugeProps(values);
  const arc = !p.linear;
  const label = values.gaugeShowLabel;
  const body = jsx("Gauge", [
    prop("value", values.value),
    prop("orientation", p.linear ? "linear" : undefined),
    arc && prop("arcStyle", p.arcStyle, "notches"),
    label && "centerValue={428_000}",
    label && prop("defaultLabel", "ARR run rate"),
    label &&
      'formatOptions={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }}',
    prop("activeFill", p.activeFill),
    prop("useGradient", values.useGradient, false),
    prop("inactiveFillOpacity", values.inactiveFillOpacity, 0.8),
    p.notches && prop("totalNotches", values.totalNotches, 40),
    p.notches && prop("spacing", values.spacing, 25),
    p.notches &&
      arc &&
      prop("notchLengthPercent", values.notchLengthPercent, 100),
    p.notches && prop("notchCornerRadius", values.notchCornerRadius, 0),
    p.notches && prop("uniformWidth", values.uniformWidth, p.linear),
    arc && prop("startAngle", values.startAngle, 135),
    arc && prop("endAngle", values.endAngle, 405),
    prop("needle", p.needle),
    prop("ruler", p.ruler, false),
  ]);
  return snippet(["Gauge"], body);
}

/** Linear gauges default to uniform notches; follow that when switching. */
function onChange(
  key: string,
  value: CustomizeValue,
  set: (key: string, value: CustomizeValue) => void
) {
  set(key, value);
  if (key === "gaugeLinear") {
    set("uniformWidth", Boolean(value));
    // Linear tracks are always notched.
    set("arcStyle", "notches");
  }
}

export function GaugeChartCustomizeControls({
  controls,
}: {
  controls: CustomizeControl[];
}) {
  return (
    <CustomizePanel
      code={gaugeSnippet}
      controls={controls}
      defaults={DEFAULTS}
      onChange={onChange}
    />
  );
}

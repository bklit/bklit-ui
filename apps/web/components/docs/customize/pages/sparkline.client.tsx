"use client";

import {
  AreaSparkline,
  BarSparkline,
  LineSparkline,
  type SparklineCrosshair,
  useSparklineHover,
} from "@bklitui/ui/charts";
import type { ReactNode } from "react";
import { useCustomize } from "@/components/docs/customize/customize-context";
import { CustomizePanel } from "@/components/docs/customize/customize-panel";
import { jsx, prop, snippet } from "@/components/docs/customize/snippet";
import type { CustomizeControl } from "@/components/docs/customize/types";
import {
  makeSparkData,
  type SparkPoint,
} from "@/components/docs/sparkline-demo";

const revenue = makeSparkData(1, 24, 4200, 40);
const visitors = makeSparkData(2, 24, 1800, -12);
const orders = makeSparkData(3, 18, 120, 2);

const formatter = new Intl.NumberFormat("en", {
  notation: "compact",
  maximumFractionDigits: 1,
});

const DEFAULTS = {
  sparklineHeight: 40,
  sparklineCurve: "monotone",
  sparklineStrokeWidth: 1.5,
  sparklineFill: "gradient",
  sparklineFillOpacity: 0.3,
  sparklineEndDot: true,
  sparklineBarGap: 2,
  sparklineBarRadius: 1,
  sparklineInactiveOpacity: 0.4,
  sparklineCrosshair: "dashed",
  dot: true,
  sparklineHoverSpring: true,
  sparklineSpringDamping: 30,
  animationDuration: 900,
};

type Values = typeof DEFAULTS;

function shared(values: Values) {
  return {
    animationDuration: values.animationDuration,
    crosshair: (values.sparklineCrosshair === "none"
      ? false
      : values.sparklineCrosshair) as SparklineCrosshair,
    dot: values.dot,
    height: values.sparklineHeight,
    hoverTransition: values.sparklineHoverSpring,
    springConfig: { damping: values.sparklineSpringDamping },
  };
}

function lineProps(values: Values) {
  return {
    curve: values.sparklineCurve as "linear" | "monotone" | "natural" | "step",
    strokeWidth: values.sparklineStrokeWidth,
  };
}

/** KPI card from the original demo: the value follows the hovered point. */
function KpiCard({
  label,
  data,
  children,
}: {
  label: string;
  data: SparkPoint[];
  children: (
    props: ReturnType<typeof useSparklineHover<SparkPoint>>
  ) => ReactNode;
}) {
  const hover = useSparklineHover<SparkPoint>();
  const shown = hover.datum ?? data.at(-1);
  const first = data[0]?.value ?? 0;
  const change = shown ? ((shown.value - first) / first) * 100 : 0;
  return (
    <div className="flex flex-col gap-2 rounded-xl border bg-card p-4">
      <div className="flex items-baseline justify-between gap-2 text-muted-foreground text-xs">
        <span>{label}</span>
        <span className="tabular-nums">{shown?.day}</span>
      </div>
      <div className="flex items-baseline gap-2">
        <span className="font-semibold text-2xl tabular-nums">
          {shown ? formatter.format(shown.value) : "—"}
        </span>
        <span
          className={
            change >= 0
              ? "text-emerald-600 text-xs tabular-nums dark:text-emerald-400"
              : "text-rose-600 text-xs tabular-nums dark:text-rose-400"
          }
        >
          {change >= 0 ? "↑" : "↓"} {Math.abs(change).toFixed(1)}%
        </span>
      </div>
      {children(hover)}
    </div>
  );
}

export function SparklineCustomizePreview() {
  const { values, replay } = useCustomize(DEFAULTS);
  const common = shared(values);
  const line = lineProps(values);
  return (
    <div
      className="grid w-full max-w-2xl gap-3 py-4 sm:grid-cols-3"
      key={replay}
    >
      <KpiCard data={revenue} label="Revenue">
        {(hover) => (
          <AreaSparkline
            data={revenue}
            dataKey="value"
            fill={values.sparklineFill as "gradient" | "solid"}
            fillOpacity={values.sparklineFillOpacity}
            {...common}
            {...line}
            {...hover.sparklineProps}
          />
        )}
      </KpiCard>
      <KpiCard data={visitors} label="Visitors">
        {(hover) => (
          <LineSparkline
            color="var(--chart-2)"
            data={visitors}
            dataKey="value"
            endDot={values.sparklineEndDot}
            {...common}
            {...line}
            {...hover.sparklineProps}
          />
        )}
      </KpiCard>
      <KpiCard data={orders} label="Orders">
        {(hover) => (
          <BarSparkline
            barGap={values.sparklineBarGap}
            barRadius={values.sparklineBarRadius}
            color="var(--chart-3)"
            data={orders}
            dataKey="value"
            inactiveOpacity={values.sparklineInactiveOpacity}
            {...common}
            {...hover.sparklineProps}
          />
        )}
      </KpiCard>
    </div>
  );
}

function sparklineSnippet(values: Values) {
  const crosshair =
    values.sparklineCrosshair === "none"
      ? "crosshair={false}"
      : prop("crosshair", values.sparklineCrosshair, "dashed");
  const common = [
    prop("height", values.sparklineHeight, 32),
    crosshair,
    prop("dot", values.dot, true),
    prop("hoverTransition", values.sparklineHoverSpring, true),
    values.sparklineHoverSpring && values.sparklineSpringDamping !== 30
      ? `springConfig={{ damping: ${values.sparklineSpringDamping} }}`
      : null,
    prop("animationDuration", values.animationDuration, 900),
  ];
  const line = [
    prop("curve", values.sparklineCurve, "monotone"),
    prop("strokeWidth", values.sparklineStrokeWidth, 1.5),
  ];
  const body = [
    jsx("AreaSparkline", [
      "data={revenue}",
      'dataKey="value"',
      ...line,
      prop("fill", values.sparklineFill, "gradient"),
      prop("fillOpacity", values.sparklineFillOpacity, 0.3),
      ...common,
    ]),
    jsx("LineSparkline", [
      'color="var(--chart-2)"',
      "data={visitors}",
      'dataKey="value"',
      ...line,
      prop("endDot", values.sparklineEndDot, false),
      ...common,
    ]),
    jsx("BarSparkline", [
      'color="var(--chart-3)"',
      "data={orders}",
      'dataKey="value"',
      prop("barGap", values.sparklineBarGap, 2),
      prop("barRadius", values.sparklineBarRadius, 1),
      prop("inactiveOpacity", values.sparklineInactiveOpacity, 0.4),
      ...common,
    ]),
  ].join("\n");
  return snippet(["AreaSparkline", "BarSparkline", "LineSparkline"], body);
}

export function SparklineCustomizeControls({
  controls,
}: {
  controls: CustomizeControl[];
}) {
  return (
    <CustomizePanel
      code={sparklineSnippet}
      controls={controls}
      defaults={DEFAULTS}
    />
  );
}

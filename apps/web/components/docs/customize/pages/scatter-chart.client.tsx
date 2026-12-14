"use client";

import {
  ChartTooltip,
  Grid,
  Scatter,
  ScatterChart,
  XAxis,
} from "@bklitui/ui/charts";
import { useCustomize } from "@/components/docs/customize/customize-context";
import { CustomizePanel } from "@/components/docs/customize/customize-panel";
import { jsx, prop, snippet } from "@/components/docs/customize/snippet";
import type { CustomizeControl } from "@/components/docs/customize/types";

const chartData = Array.from({ length: 24 }, (_, i) => ({
  date: new Date(2023, i, 1),
  sessions: Math.floor(140 + Math.sin(i / 3) * 90 + ((i * 11) % 40)),
  conversions: Math.floor(70 + Math.cos(i / 2.5) * 55 + ((i * 7) % 35)),
}));

const DEFAULTS = {
  fill: "var(--chart-1)",
  scatterRadius: 5,
  scatterSecondSeries: true,
  scatterShowRings: false,
  scatterRingGap: 2,
  scatterRingWidth: 2,
  scatterFadeOnHover: true,
  scatterInactiveMode: "opacity",
  scatterInactiveOpacity: 0.3,
  scatterShowActiveHighlight: true,
  scatterJitter: false,
  scatterJitterX: 0.35,
  gridHorizontal: true,
  gridVertical: false,
  showTooltipDatePill: true,
  showCrosshair: true,
  animationDuration: 1100,
};

type Values = typeof DEFAULTS;

function scatterProps(values: Values) {
  return {
    fadeOnHover: values.scatterFadeOnHover,
    inactiveMode: values.scatterInactiveMode as "opacity" | "blur",
    inactiveOpacity: values.scatterInactiveOpacity,
    radius: values.scatterRadius,
    ringGap: values.scatterRingGap,
    showActiveHighlight: values.scatterShowActiveHighlight,
    strokeWidth: values.scatterShowRings ? values.scatterRingWidth : 0,
  };
}

export function ScatterChartCustomizePreview() {
  const { values, replay } = useCustomize(DEFAULTS);
  const scatter = scatterProps(values);
  return (
    <div className="w-full">
      <ScatterChart
        animationDuration={values.animationDuration}
        data={chartData}
        jitter={values.scatterJitter ? { x: values.scatterJitterX } : undefined}
        key={replay}
      >
        {values.gridHorizontal || values.gridVertical ? (
          <Grid
            horizontal={values.gridHorizontal}
            vertical={values.gridVertical}
          />
        ) : null}
        <Scatter dataKey="sessions" fill={values.fill} {...scatter} />
        {values.scatterSecondSeries ? (
          <Scatter dataKey="conversions" {...scatter} />
        ) : null}
        <XAxis />
        <ChartTooltip
          showCrosshair={values.showCrosshair}
          showDatePill={values.showTooltipDatePill}
        />
      </ScatterChart>
    </div>
  );
}

function scatterChartSnippet(values: Values) {
  const p = scatterProps(values);
  const scatterAttrs = (dataKey: string, fill?: string) => [
    prop("dataKey", dataKey),
    fill ? prop("fill", fill, "var(--chart-1)") : null,
    prop("radius", p.radius, 5),
    prop("strokeWidth", p.strokeWidth, 0),
    p.strokeWidth > 0 ? prop("ringGap", p.ringGap, 2) : null,
    prop("fadeOnHover", p.fadeOnHover, true),
    p.fadeOnHover ? prop("inactiveMode", p.inactiveMode, "opacity") : null,
    p.fadeOnHover ? prop("inactiveOpacity", p.inactiveOpacity, 0.3) : null,
    prop("showActiveHighlight", p.showActiveHighlight, true),
  ];
  const grid = values.gridHorizontal || values.gridVertical;
  const jitter = values.scatterJitter
    ? `jitter={{ x: ${values.scatterJitterX} }}`
    : null;
  const body = jsx(
    "ScatterChart",
    [
      "data={data}",
      jitter,
      prop("animationDuration", values.animationDuration, 1100),
    ],
    [
      grid &&
        jsx("Grid", [
          prop("horizontal", values.gridHorizontal),
          prop("vertical", values.gridVertical, false),
        ]),
      jsx("Scatter", scatterAttrs("sessions", values.fill)),
      values.scatterSecondSeries && jsx("Scatter", scatterAttrs("conversions")),
      "<XAxis />",
      jsx("ChartTooltip", [
        prop("showDatePill", values.showTooltipDatePill, true),
        prop("showCrosshair", values.showCrosshair, true),
      ]),
    ]
  );
  return snippet(
    ["ScatterChart", grid && "Grid", "Scatter", "XAxis", "ChartTooltip"],
    body
  );
}

export function ScatterChartCustomizeControls({
  controls,
}: {
  controls: CustomizeControl[];
}) {
  return (
    <CustomizePanel
      code={scatterChartSnippet}
      controls={controls}
      defaults={DEFAULTS}
    />
  );
}

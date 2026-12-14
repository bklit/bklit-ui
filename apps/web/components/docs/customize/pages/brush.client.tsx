"use client";

import {
  Area,
  AreaChart,
  ChartBrush,
  ChartBrushLayout,
  type ChartBrushPatternPreset,
  ChartTooltip,
  Grid,
  Line,
  LineChart,
  XAxis,
} from "@bklitui/ui/charts";
import { useCustomize } from "@/components/docs/customize/customize-context";
import { CustomizePanel } from "@/components/docs/customize/customize-panel";
import {
  exprProp,
  jsx,
  prop,
  snippet,
} from "@/components/docs/customize/snippet";
import type { CustomizeControl } from "@/components/docs/customize/types";

const DATA_KEY = "value";

/** Same series as `AreaChartBrushDemo`. */
const brushData = Array.from({ length: 30 }, (_, index) => {
  const date = new Date("2025-01-01");
  date.setDate(date.getDate() + index);
  return {
    date,
    [DATA_KEY]: Math.round(420 + Math.sin(index * 0.7) * 90 + index * 14),
  };
});

const brushStripMargin = { top: 4, right: 40, bottom: 4, left: 40 };
const FILL_STYLE = { aspectRatio: "unset", height: "100%" } as const;

function selectionColor(chartVar: string) {
  return `color-mix(in oklch, ${chartVar} 20%, transparent)`;
}

const DEFAULTS = {
  chart: "area",
  brushHeight: 72,
  brushAreaOpacity: 0.15,
  brushFadeEdges: true,
  brushBlur: 1.5,
  brushSelectionPatternEnabled: true,
  brushSelectionPattern: "diagonal-up",
  brushSelectionPatternColor: selectionColor("var(--chart-1)"),
  brushSelectionPatternScale: 1,
};

type Values = typeof DEFAULTS;

function brushProps(values: Values) {
  return {
    fadeOuterEdges: values.brushFadeEdges,
    blurPx: values.brushBlur,
    selectionPattern: values.brushSelectionPatternEnabled
      ? {
          color: values.brushSelectionPatternColor,
          preset: values.brushSelectionPattern as ChartBrushPatternPreset,
          scale:
            values.brushSelectionPatternScale === 1
              ? undefined
              : values.brushSelectionPatternScale,
        }
      : undefined,
  };
}

export function BrushCustomizePreview() {
  const { values, replay } = useCustomize(DEFAULTS);
  const line = values.chart === "line";
  const Chart = line ? LineChart : AreaChart;
  return (
    <div className="w-full" style={{ height: 360 }}>
      <ChartBrushLayout
        brushStrip={(brushLayout) => (
          <Chart
            animationDuration={0}
            className="size-full"
            data={brushData}
            margin={brushStripMargin}
            status="ready"
            style={FILL_STYLE}
          >
            {line ? (
              <Line
                animate={false}
                dataKey={DATA_KEY}
                fadeEdges
                showHighlight={false}
                strokeWidth={1.5}
              />
            ) : (
              <Area
                animate={false}
                dataKey={DATA_KEY}
                fadeEdges
                fill="var(--chart-line-primary)"
                fillOpacity={values.brushAreaOpacity}
                showHighlight={false}
                strokeWidth={2}
              />
            )}
            <ChartBrush
              {...brushProps(values)}
              initialSelection={brushLayout.brushSelection ?? undefined}
              onSelectionChange={brushLayout.onBrushSelectionChange}
            />
          </Chart>
        )}
        data={brushData}
        enabled
        height={values.brushHeight}
        key={replay}
      >
        {(brushLayout) => (
          <Chart
            className="size-full"
            data={brushData}
            style={FILL_STYLE}
            tweenYDomainOnXDomainChange
            xDomain={brushLayout.xDomain}
            xDomainSlotCount={brushLayout.xDomainSlotCount}
            yDomainTween
          >
            <Grid horizontal stroke="var(--chart-grid)" />
            {line ? (
              <Line dataKey={DATA_KEY} fadeEdges strokeWidth={2} />
            ) : (
              <Area
                dataKey={DATA_KEY}
                fadeEdges
                fill="var(--chart-line-primary)"
                fillOpacity={0.35}
                strokeWidth={2}
              />
            )}
            <XAxis />
            <ChartTooltip />
          </Chart>
        )}
      </ChartBrushLayout>
    </div>
  );
}

function brushSnippet(values: Values) {
  const line = values.chart === "line";
  const chart = line ? "LineChart" : "AreaChart";
  const p = brushProps(values);
  const pattern = p.selectionPattern
    ? `{ preset: "${p.selectionPattern.preset}", color: "${p.selectionPattern.color}"${
        p.selectionPattern.scale === undefined
          ? ""
          : `, scale: ${p.selectionPattern.scale}`
      } }`
    : null;
  const strip = jsx(
    chart,
    [
      "animationDuration={0}",
      "data={data}",
      'status="ready"',
      'style={{ aspectRatio: "unset", height: "100%" }}',
    ],
    [
      line
        ? '<Line animate={false} dataKey="value" showHighlight={false} />'
        : jsx("Area", [
            "animate={false}",
            'dataKey="value"',
            prop("fillOpacity", values.brushAreaOpacity),
            "showHighlight={false}",
          ]),
      jsx("ChartBrush", [
        "initialSelection={layout.brushSelection ?? undefined}",
        "onSelectionChange={layout.onBrushSelectionChange}",
        prop("fadeOuterEdges", p.fadeOuterEdges, true),
        prop("blurPx", p.blurPx, 1.5),
        exprProp("selectionPattern", pattern),
      ]),
    ]
  );
  const main = jsx(
    chart,
    [
      "data={data}",
      "tweenYDomainOnXDomainChange",
      "xDomain={layout.xDomain}",
      "xDomainSlotCount={layout.xDomainSlotCount}",
      "yDomainTween",
    ],
    [
      "<Grid horizontal />",
      line
        ? '<Line dataKey="value" />'
        : '<Area dataKey="value" fillOpacity={0.35} />',
      "<XAxis />",
      "<ChartTooltip />",
    ]
  );
  const body = `<ChartBrushLayout
  data={data}
  enabled
  height={${values.brushHeight}}
  brushStrip={(layout) => (
${strip
  .split("\n")
  .map((l) => `    ${l}`)
  .join("\n")}
  )}
>
  {(layout) => (
${main
  .split("\n")
  .map((l) => `    ${l}`)
  .join("\n")}
  )}
</ChartBrushLayout>`;
  return snippet(
    [
      "ChartBrushLayout",
      "ChartBrush",
      chart,
      line ? "Line" : "Area",
      "Grid",
      "XAxis",
      "ChartTooltip",
    ],
    body
  );
}

export function BrushCustomizeControls({
  controls,
}: {
  controls: CustomizeControl[];
}) {
  return (
    <CustomizePanel
      code={brushSnippet}
      controls={controls}
      defaults={DEFAULTS}
    />
  );
}

"use client";

import {
  Legend,
  LegendItemComponent,
  type LegendItemData,
  LegendLabel,
  LegendMarker,
  LegendProgress,
  LegendValue,
  Ring,
  RingCenter,
  RingChart,
  type RingData,
  RingGrid,
} from "@bklitui/ui/charts";
import { useState } from "react";
import { useCustomize } from "@/components/docs/customize/customize-context";
import { CustomizePanel } from "@/components/docs/customize/customize-panel";
import { jsx, prop, snippet } from "@/components/docs/customize/snippet";
import type { CustomizeControl } from "@/components/docs/customize/types";

const sessionsData: RingData[] = [
  { label: "Organic", value: 4250, maxValue: 5000, color: "#0ea5e9" },
  { label: "Paid", value: 3120, maxValue: 5000, color: "#a855f7" },
  { label: "Email", value: 2100, maxValue: 5000, color: "#f59e0b" },
  { label: "Social", value: 1580, maxValue: 5000, color: "#10b981" },
  { label: "Referral", value: 1050, maxValue: 5000, color: "#ef4444" },
  { label: "Direct", value: 747, maxValue: 5000, color: "#6366f1" },
];

const legendItems: LegendItemData[] = sessionsData.map((d) => ({
  label: d.label,
  value: d.value,
  maxValue: d.maxValue,
  color: d.color ?? "",
}));

const SIZE = 320;

interface Arc {
  start: number;
  end: number;
  code?: string[];
}

const FULL_ARC: Arc = { start: -90, end: 270 };

/** Arc presets in degrees; 0 is 12 o'clock, clockwise (d3 convention). */
const ARCS: Record<string, Arc> = {
  full: FULL_ARC,
  gauge: {
    start: -135,
    end: 135,
    code: ["startAngle={-Math.PI * 0.75}", "endAngle={Math.PI * 0.75}"],
  },
  half: { start: -90, end: 90, code: ["endAngle={Math.PI / 2}"] },
};

function arcFor(id: string): Arc {
  return ARCS[id] ?? FULL_ARC;
}

const DEFAULTS = {
  ringStrokeWidth: 12,
  ringGap: 6,
  ringBaseInnerRadius: 60,
  arc: "full",
  ringLineCap: "round",
  ringShowGlow: true,
  showCenter: true,
  showGrid: false,
  ringGridShowSpokes: true,
  ringGridShowLabels: true,
  ringGridStrokeOpacity: 0.2,
  showLegend: true,
  legendShowMarker: true,
  legendShowValue: true,
  legendShowProgress: true,
};

type Values = typeof DEFAULTS;

const toRad = (deg: number) => (deg * Math.PI) / 180;

export function RingChartCustomizePreview() {
  const { values, replay } = useCustomize(DEFAULTS);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const arc = arcFor(values.arc);

  return (
    <div className="flex w-full min-w-0 max-w-full flex-col items-center justify-center gap-8 lg:w-auto lg:flex-row lg:gap-12">
      <RingChart
        baseInnerRadius={values.ringBaseInnerRadius}
        data={sessionsData}
        endAngle={toRad(arc.end)}
        hoveredIndex={hoveredIndex}
        key={replay}
        onHoverChange={setHoveredIndex}
        ringGap={values.ringGap}
        size={SIZE}
        startAngle={toRad(arc.start)}
        strokeWidth={values.ringStrokeWidth}
      >
        {values.showGrid ? (
          <RingGrid
            showLabels={values.ringGridShowLabels}
            showSpokes={values.ringGridShowSpokes}
            strokeOpacity={values.ringGridStrokeOpacity}
          />
        ) : null}
        {sessionsData.map((item, index) => (
          <Ring
            index={index}
            key={item.label}
            lineCap={values.ringLineCap as "round" | "butt"}
            showGlow={values.ringShowGlow}
          />
        ))}
        {values.showCenter ? (
          <RingCenter defaultLabel="Total Sessions" />
        ) : null}
      </RingChart>

      {values.showLegend ? (
        <Legend
          hoveredIndex={hoveredIndex}
          items={legendItems}
          onHoverChange={setHoveredIndex}
          title="Sessions by Channel"
        >
          <LegendItemComponent className="grid grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-1">
            {values.legendShowMarker ? <LegendMarker /> : null}
            <LegendLabel
              className={values.legendShowMarker ? undefined : "col-span-2"}
            />
            {values.legendShowValue ? <LegendValue showPercentage /> : <span />}
            {values.legendShowProgress ? (
              <div className="col-span-full">
                <LegendProgress />
              </div>
            ) : null}
          </LegendItemComponent>
        </Legend>
      ) : null}
    </div>
  );
}

function ringSnippet(values: Values) {
  const arc = arcFor(values.arc);
  const chart = jsx(
    "RingChart",
    [
      "data={data}",
      `size={${SIZE}}`,
      prop("strokeWidth", values.ringStrokeWidth, 12),
      prop("ringGap", values.ringGap, 6),
      prop("baseInnerRadius", values.ringBaseInnerRadius, 60),
      ...(arc.code ?? []),
      values.showLegend ? "hoveredIndex={hoveredIndex}" : null,
      values.showLegend ? "onHoverChange={setHoveredIndex}" : null,
    ],
    [
      values.showGrid &&
        jsx("RingGrid", [
          prop("showSpokes", values.ringGridShowSpokes, true),
          prop("showLabels", values.ringGridShowLabels, true),
          prop("strokeOpacity", values.ringGridStrokeOpacity, 0.2),
        ]),
      `{data.map((item, index) => (\n  ${jsx("Ring", [
        "index={index}",
        "key={item.label}",
        prop("lineCap", values.ringLineCap, "round"),
        prop("showGlow", values.ringShowGlow, true),
      ])}\n))}`,
      values.showCenter && '<RingCenter defaultLabel="Total Sessions" />',
    ]
  );
  const legend =
    values.showLegend &&
    jsx(
      "Legend",
      [
        "items={data}",
        "hoveredIndex={hoveredIndex}",
        "onHoverChange={setHoveredIndex}",
        'title="Sessions by Channel"',
      ],
      [
        jsx(
          "LegendItemComponent",
          ['className="grid grid-cols-[auto_1fr_auto] items-center gap-x-3"'],
          [
            values.legendShowMarker && "<LegendMarker />",
            "<LegendLabel />",
            values.legendShowValue && "<LegendValue showPercentage />",
            values.legendShowProgress &&
              '<div className="col-span-full">\n  <LegendProgress />\n</div>',
          ]
        ),
      ]
    );
  const body = legend
    ? `const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);\n\n${jsx(
        "div",
        ['className="flex items-center gap-12"'],
        [chart, legend]
      )}`
    : chart;
  return snippet(
    [
      "RingChart",
      values.showGrid && "RingGrid",
      "Ring",
      values.showCenter && "RingCenter",
      values.showLegend && "Legend",
      values.showLegend && "LegendItemComponent",
      values.showLegend && values.legendShowMarker && "LegendMarker",
      values.showLegend && "LegendLabel",
      values.showLegend && values.legendShowValue && "LegendValue",
      values.showLegend && values.legendShowProgress && "LegendProgress",
    ],
    body,
    {
      extraImports: [values.showLegend && 'import { useState } from "react";'],
    }
  );
}

export function RingChartCustomizeControls({
  controls,
}: {
  controls: CustomizeControl[];
}) {
  return (
    <CustomizePanel
      code={ringSnippet}
      controls={controls}
      defaults={DEFAULTS}
    />
  );
}

"use client";

import {
  Legend,
  LegendItemComponent,
  LegendLabel,
  LegendMarker,
  LegendValue,
  PieCenter,
  PieChart,
  type PieData,
  PieSlice,
  type PieSliceHoverEffect,
  PieTicks,
  type PieTicksHoverEffect,
} from "@bklitui/ui/charts";
import { useState } from "react";
import { useCustomize } from "@/components/docs/customize/customize-context";
import { CustomizePanel } from "@/components/docs/customize/customize-panel";
import { jsx, prop, snippet } from "@/components/docs/customize/snippet";
import type { CustomizeControl } from "@/components/docs/customize/types";

const salesData: PieData[] = [
  { label: "Electronics", value: 4250, color: "#0ea5e9" },
  { label: "Clothing", value: 3120, color: "#a855f7" },
  { label: "Food", value: 2100, color: "#f59e0b" },
  { label: "Home", value: 1580, color: "#10b981" },
  { label: "Other", value: 1050, color: "#ef4444" },
];

const legendItems = salesData.map((d) => ({
  label: d.label,
  value: d.value,
  color: d.color ?? "",
}));

const SIZE = 280;

const DEFAULTS = {
  pieStyle: "slices",
  pieTickCount: 96,
  pieTickWidth: 2.5,
  pieTickHoverEffect: "slice",
  innerRadius: 0,
  padAngle: 0,
  pieCornerRadius: 0,
  pieHoverEffect: "translate",
  pieHoverOffset: 10,
  pieStartAngleDeg: -90,
  pieEndAngleDeg: 270,
  showCenter: true,
  centerValueDisplay: "value",
  showLegend: true,
  legendShowMarker: true,
  legendShowValue: true,
};

type Values = typeof DEFAULTS;

const toRad = (deg: number) => (deg * Math.PI) / 180;

export function PieChartCustomizePreview() {
  const { values, replay } = useCustomize(DEFAULTS);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const ticks = values.pieStyle === "ticks";
  const showCenter = values.innerRadius > 0 && values.showCenter;

  return (
    <div className="flex w-full min-w-0 max-w-full flex-col items-center justify-center gap-8 lg:w-auto lg:flex-row lg:gap-12">
      <PieChart
        cornerRadius={ticks ? 0 : values.pieCornerRadius}
        data={salesData}
        endAngle={toRad(values.pieEndAngleDeg)}
        hoveredIndex={hoveredIndex}
        hoverOffset={values.pieHoverOffset}
        innerRadius={values.innerRadius}
        key={replay}
        onHoverChange={setHoveredIndex}
        padAngle={values.padAngle}
        size={SIZE}
        startAngle={toRad(values.pieStartAngleDeg)}
      >
        {ticks ? (
          <PieTicks
            count={values.pieTickCount}
            hoverEffect={values.pieTickHoverEffect as PieTicksHoverEffect}
            strokeWidth={values.pieTickWidth}
          />
        ) : (
          salesData.map((item, index) => (
            <PieSlice
              hoverEffect={values.pieHoverEffect as PieSliceHoverEffect}
              index={index}
              key={item.label}
            />
          ))
        )}
        {showCenter ? (
          <PieCenter
            defaultLabel="Total Sales"
            valueDisplay={values.centerValueDisplay as "value" | "percent"}
          />
        ) : null}
      </PieChart>

      {values.showLegend ? (
        <Legend
          hoveredIndex={hoveredIndex}
          items={legendItems}
          onHoverChange={setHoveredIndex}
          title="Sales by Category"
        >
          <LegendItemComponent className="flex items-center gap-3">
            {values.legendShowMarker ? <LegendMarker /> : null}
            <LegendLabel className="flex-1" />
            {values.legendShowValue ? <LegendValue showPercentage /> : null}
          </LegendItemComponent>
        </Legend>
      ) : null}
    </div>
  );
}

function angleProp(name: string, deg: number, defaultDeg: number) {
  return deg === defaultDeg ? null : `${name}={(${deg} * Math.PI) / 180}`;
}

function pieSnippet(values: Values) {
  const ticks = values.pieStyle === "ticks";
  const showCenter = values.innerRadius > 0 && values.showCenter;
  const chart = jsx(
    "PieChart",
    [
      "data={data}",
      `size={${SIZE}}`,
      prop("innerRadius", values.innerRadius, 0),
      prop("padAngle", values.padAngle, 0),
      ticks ? null : prop("cornerRadius", values.pieCornerRadius, 0),
      prop("hoverOffset", values.pieHoverOffset, 10),
      angleProp("startAngle", values.pieStartAngleDeg, -90),
      angleProp("endAngle", values.pieEndAngleDeg, 270),
      values.showLegend ? "hoveredIndex={hoveredIndex}" : null,
      values.showLegend ? "onHoverChange={setHoveredIndex}" : null,
    ],
    [
      ticks
        ? jsx("PieTicks", [
            prop("count", values.pieTickCount, 96),
            prop("strokeWidth", values.pieTickWidth, 2.5),
            prop("hoverEffect", values.pieTickHoverEffect, "slice"),
          ])
        : `{data.map((item, index) => (\n${jsx("PieSlice", [
            "index={index}",
            "key={item.label}",
            prop("hoverEffect", values.pieHoverEffect, "translate"),
          ])
            .split("\n")
            .map((l) => `  ${l}`)
            .join("\n")}\n))}`,
      showCenter
        ? jsx("PieCenter", [
            'defaultLabel="Total Sales"',
            prop("valueDisplay", values.centerValueDisplay, "value"),
          ])
        : null,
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
        'title="Sales by Category"',
      ],
      [
        jsx(
          "LegendItemComponent",
          ['className="flex items-center gap-3"'],
          [
            values.legendShowMarker && "<LegendMarker />",
            '<LegendLabel className="flex-1" />',
            values.legendShowValue && "<LegendValue showPercentage />",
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
      "PieChart",
      ticks ? "PieTicks" : "PieSlice",
      showCenter && "PieCenter",
      values.showLegend && "Legend",
      values.showLegend && "LegendItemComponent",
      values.showLegend && values.legendShowMarker && "LegendMarker",
      values.showLegend && "LegendLabel",
      values.showLegend && values.legendShowValue && "LegendValue",
    ],
    body,
    {
      extraImports: [values.showLegend && 'import { useState } from "react";'],
    }
  );
}

export function PieChartCustomizeControls({
  controls,
}: {
  controls: CustomizeControl[];
}) {
  return (
    <CustomizePanel code={pieSnippet} controls={controls} defaults={DEFAULTS} />
  );
}

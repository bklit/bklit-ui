"use client";

import {
  buildArcs,
  SunburstBreadcrumb,
  SunburstCenter,
  SunburstChart,
  SunburstHint,
  SunburstLabels,
  SunburstSegment,
} from "@bklitui/ui/charts";
import { useMemo, useState } from "react";
import { useCustomize } from "@/components/docs/customize/customize-context";
import { CustomizePanel } from "@/components/docs/customize/customize-panel";
import {
  indent,
  jsx,
  prop,
  snippet,
} from "@/components/docs/customize/snippet";
import type { CustomizeControl } from "@/components/docs/customize/types";
import { sunburstDemoData } from "@/components/docs/sunburst-chart-demo-data";
import { SunburstDrillBreadcrumb } from "@/components/docs/sunburst-drill-breadcrumb";

const DEFAULTS = {
  palette: "chart",
  size: 440,
  pieHoverOffset: 8,
  sunburstShowLabels: true,
  sunburstLabelFontSize: 11,
  sunburstLabelColor: "var(--chart-label)",
  sunburstLabelOutlineColor: "var(--chart-background)",
  sunburstLabelOutlineWidth: 2.5,
  showBreadcrumb: true,
  showCenter: true,
  showHint: true,
  enterStaggerScale: 1,
};

type Values = typeof DEFAULTS;

/** `undefined` = the chart's own palette (`--chart-1` … `--chart-5`). */
const PALETTES: Record<string, readonly string[] | undefined> = {
  chart: undefined,
  reverse: [
    "var(--chart-5)",
    "var(--chart-4)",
    "var(--chart-3)",
    "var(--chart-2)",
    "var(--chart-1)",
  ],
  status: [
    "var(--chart-positive)",
    "var(--chart-line-primary)",
    "var(--chart-line-secondary)",
    "var(--chart-negative)",
  ],
  mono: ["var(--foreground)"],
};

const { arcs, rootId } = buildArcs(sunburstDemoData);

function SunburstPreview({ values }: { values: Values }) {
  const [focusId, setFocusId] = useState(rootId);
  const palette = PALETTES[values.palette];
  const segments = useMemo(
    () =>
      arcs.map((arc) => (
        <SunburstSegment
          color={palette?.[arc.categoryIndex % palette.length]}
          index={arc.arcIndex}
          key={arc.id}
        />
      )),
    [palette]
  );
  return (
    <SunburstChart
      className="mx-auto"
      data={sunburstDemoData}
      enterStaggerScale={values.enterStaggerScale}
      focusId={focusId}
      hoverPop={values.pieHoverOffset}
      onFocusChange={setFocusId}
      size={values.size}
    >
      {values.showBreadcrumb ? (
        <SunburstBreadcrumb>
          <SunburstDrillBreadcrumb />
        </SunburstBreadcrumb>
      ) : null}
      {segments}
      {values.showCenter ? <SunburstCenter /> : null}
      {values.sunburstShowLabels ? (
        <SunburstLabels
          fill={values.sunburstLabelColor}
          fontSize={values.sunburstLabelFontSize}
          stroke={values.sunburstLabelOutlineColor}
          strokeWidth={values.sunburstLabelOutlineWidth}
        />
      ) : null}
      {values.showHint ? <SunburstHint /> : null}
    </SunburstChart>
  );
}

export function SunburstChartCustomizePreview() {
  const { values, replay } = useCustomize(DEFAULTS);
  return <SunburstPreview key={replay} values={values} />;
}

function sunburstSnippet(values: Values) {
  const palette = PALETTES[values.palette];
  const body = jsx(
    "SunburstChart",
    [
      "data={data}",
      prop("size", values.size, 520),
      prop("hoverPop", values.pieHoverOffset, 8),
      prop("enterStaggerScale", values.enterStaggerScale, 1),
    ],
    [
      values.showBreadcrumb &&
        jsx(
          "SunburstBreadcrumb",
          [],
          ["<DrillBreadcrumb /> {/* see Breadcrumb composition */}"]
        ),
      `{arcs.map((arc) => (\n${indent(
        jsx("SunburstSegment", [
          palette && "color={palette[arc.categoryIndex % palette.length]}",
          "index={arc.arcIndex}",
          "key={arc.id}",
        ])
      )}\n))}`,
      values.showCenter && "<SunburstCenter />",
      values.sunburstShowLabels &&
        jsx("SunburstLabels", [
          prop("fontSize", values.sunburstLabelFontSize, 11),
          prop("fill", values.sunburstLabelColor, "var(--chart-label)"),
          prop(
            "stroke",
            values.sunburstLabelOutlineColor,
            "var(--chart-background)"
          ),
          prop("strokeWidth", values.sunburstLabelOutlineWidth, 2.5),
        ]),
      values.showHint && "<SunburstHint />",
    ]
  );
  const setup = [
    palette &&
      `const palette = [\n${palette.map((c) => `  "${c}",`).join("\n")}\n];`,
    "const { arcs } = buildArcs(data);",
  ]
    .filter(Boolean)
    .join("\n");
  return snippet(
    [
      "buildArcs",
      values.showBreadcrumb && "SunburstBreadcrumb",
      values.showCenter && "SunburstCenter",
      "SunburstChart",
      values.showHint && "SunburstHint",
      values.sunburstShowLabels && "SunburstLabels",
      "SunburstSegment",
    ],
    `${setup}\n\n${body}`
  );
}

export function SunburstChartCustomizeControls({
  controls,
}: {
  controls: CustomizeControl[];
}) {
  return (
    <CustomizePanel
      code={sunburstSnippet}
      controls={controls}
      defaults={DEFAULTS}
    />
  );
}

"use client";

import {
  Legend,
  LegendItemComponent,
  type LegendItemData,
  LegendLabel,
  LegendMarker,
  LegendValue,
  RadarArea,
  RadarAxis,
  RadarChart,
  type RadarData,
  RadarGrid,
  RadarLabels,
  type RadarMetric,
} from "@bklitui/ui/charts";
import { useState } from "react";
import { useCustomize } from "@/components/docs/customize/customize-context";
import { CustomizePanel } from "@/components/docs/customize/customize-panel";
import { jsx, prop, snippet } from "@/components/docs/customize/snippet";
import type { CustomizeControl } from "@/components/docs/customize/types";

const metrics: RadarMetric[] = [
  { key: "engagement", label: "Engagement" },
  { key: "pagesPerSession", label: "Pages/Session" },
  { key: "sessionDuration", label: "Session Duration" },
  { key: "conversionRate", label: "Conversion" },
  { key: "bounceInverse", label: "Retention" },
];

const campaignData: RadarData[] = [
  {
    label: "Google Search",
    color: "#3b82f6",
    values: {
      engagement: 72,
      pagesPerSession: 68,
      sessionDuration: 70,
      conversionRate: 75,
      bounceInverse: 65,
    },
  },
  {
    label: "Display Ads",
    color: "#f59e0b",
    values: {
      engagement: 85,
      pagesPerSession: 45,
      sessionDuration: 40,
      conversionRate: 30,
      bounceInverse: 88,
    },
  },
  {
    label: "Newsletter",
    color: "#10b981",
    values: {
      engagement: 45,
      pagesPerSession: 90,
      sessionDuration: 92,
      conversionRate: 88,
      bounceInverse: 42,
    },
  },
  {
    label: "Social",
    color: "#ec4899",
    values: {
      engagement: 95,
      pagesPerSession: 35,
      sessionDuration: 25,
      conversionRate: 55,
      bounceInverse: 78,
    },
  },
];

const legendItems: LegendItemData[] = campaignData.map((d, index) => ({
  label: d.label,
  value: Object.values(d.values).reduce((a, b) => a + b, 0) / metrics.length,
  maxValue: 100,
  color: d.color ?? `var(--chart-${index + 1})`,
}));

// Snippet text for `formatValue`; "$" kept apart so it isn't a placeholder.
const LEGEND_VALUE_CODE = `<LegendValue formatValue={(v) => \`${"$"}{v.toFixed(0)}%\`} />`;

const formatPercent = (v: number) => `${v.toFixed(0)}%`;

const DEFAULTS = {
  radarLevels: 5,
  radarMargin: 60,
  showRadarGrid: true,
  radarGridStrokeOpacity: 0.6,
  radarAxisStrokeOpacity: 0.6,
  radarLabelFontSize: 11,
  radarLabelOffset: 24,
  radarLabelsInteractive: true,
  radarShowPoints: true,
  radarShowStroke: true,
  radarShowGlow: false,
  enterDurationMs: 1100,
  hoverChangeDelayMs: 350,
  lockOnPointClick: true,
  showLegend: true,
  legendShowMarker: true,
  legendShowValue: true,
};

type Values = typeof DEFAULTS;

export function RadarChartCustomizePreview() {
  const { values, replay } = useCustomize(DEFAULTS);
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  return (
    <div className="flex w-full min-w-0 max-w-full flex-col items-center justify-center gap-8 lg:w-auto lg:flex-row lg:gap-12">
      <RadarChart
        className="w-full max-w-[400px] lg:w-[400px] lg:shrink-0"
        data={campaignData}
        enterDurationMs={values.enterDurationMs}
        hoverChangeDelayMs={values.hoverChangeDelayMs}
        hoveredIndex={hoveredIndex}
        key={replay}
        levels={values.radarLevels}
        lockOnPointClick={values.lockOnPointClick}
        margin={values.radarMargin}
        metrics={metrics}
        onHoverChange={setHoveredIndex}
      >
        <RadarGrid
          showLabels={values.showRadarGrid}
          strokeOpacity={values.radarGridStrokeOpacity}
        />
        <RadarAxis strokeOpacity={values.radarAxisStrokeOpacity} />
        <RadarLabels
          fontSize={values.radarLabelFontSize}
          interactive={values.radarLabelsInteractive}
          offset={values.radarLabelOffset}
        />
        {campaignData.map((item, index) => (
          <RadarArea
            index={index}
            key={item.label}
            showGlow={values.radarShowGlow}
            showPoints={values.radarShowPoints}
            showStroke={values.radarShowStroke}
          />
        ))}
      </RadarChart>

      {values.showLegend ? (
        <Legend
          hoveredIndex={hoveredIndex}
          items={legendItems}
          onHoverChange={setHoveredIndex}
          title="Campaign Performance"
        >
          <LegendItemComponent className="flex items-center gap-3">
            {values.legendShowMarker ? <LegendMarker /> : null}
            <LegendLabel className="flex-1" />
            {values.legendShowValue ? (
              <LegendValue formatValue={formatPercent} />
            ) : null}
          </LegendItemComponent>
        </Legend>
      ) : null}
    </div>
  );
}

function radarSnippet(values: Values) {
  const chart = jsx(
    "RadarChart",
    [
      "data={data}",
      "metrics={metrics}",
      "size={400}",
      prop("levels", values.radarLevels, 5),
      prop("margin", values.radarMargin, 60),
      prop("enterDurationMs", values.enterDurationMs, 1100),
      prop("hoverChangeDelayMs", values.hoverChangeDelayMs, 350),
      prop("lockOnPointClick", values.lockOnPointClick, true),
      values.showLegend ? "hoveredIndex={hoveredIndex}" : null,
      values.showLegend ? "onHoverChange={setHoveredIndex}" : null,
    ],
    [
      jsx("RadarGrid", [
        prop("showLabels", values.showRadarGrid, true),
        prop("strokeOpacity", values.radarGridStrokeOpacity, 0.6),
      ]),
      jsx("RadarAxis", [
        prop("strokeOpacity", values.radarAxisStrokeOpacity, 0.6),
      ]),
      jsx("RadarLabels", [
        prop("fontSize", values.radarLabelFontSize, 11),
        prop("offset", values.radarLabelOffset, 24),
        prop("interactive", values.radarLabelsInteractive, false),
      ]),
      `{data.map((item, index) => (\n  ${jsx("RadarArea", [
        "index={index}",
        "key={item.label}",
        prop("showPoints", values.radarShowPoints, true),
        prop("showStroke", values.radarShowStroke, true),
        prop("showGlow", values.radarShowGlow, false),
      ])}\n))}`,
    ]
  );
  const legend =
    values.showLegend &&
    jsx(
      "Legend",
      [
        "items={legendItems}",
        "hoveredIndex={hoveredIndex}",
        "onHoverChange={setHoveredIndex}",
        'title="Campaign Performance"',
      ],
      [
        jsx(
          "LegendItemComponent",
          ['className="flex items-center gap-3"'],
          [
            values.legendShowMarker && "<LegendMarker />",
            '<LegendLabel className="flex-1" />',
            values.legendShowValue && LEGEND_VALUE_CODE,
          ]
        ),
      ]
    );
  const legendItemsCode = `// One legend row per series: its average score.
const legendItems = data.map((d) => ({
  label: d.label,
  value:
    Object.values(d.values).reduce((a, b) => a + b, 0) / metrics.length,
  maxValue: 100,
  color: d.color ?? "",
}));`;
  const body = legend
    ? `${legendItemsCode}\n\nconst [hoveredIndex, setHoveredIndex] = useState<number | null>(null);\n\n${jsx(
        "div",
        ['className="flex items-center gap-12"'],
        [chart, legend]
      )}`
    : chart;
  return snippet(
    [
      "RadarChart",
      "RadarGrid",
      "RadarAxis",
      "RadarLabels",
      "RadarArea",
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

export function RadarChartCustomizeControls({
  controls,
}: {
  controls: CustomizeControl[];
}) {
  return (
    <CustomizePanel
      code={radarSnippet}
      controls={controls}
      defaults={DEFAULTS}
    />
  );
}

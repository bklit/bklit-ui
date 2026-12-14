"use client";

import {
  Band,
  ChartTooltip,
  ComposedChart,
  Grid,
  Line,
  Scatter,
  SeriesBar,
  XAxis,
} from "@bklitui/ui/charts";
import { curveCatmullRom } from "d3-shape";
import {
  COMPOSED_FEATURED_Y_DOMAINS,
  composedFeaturedChartData,
} from "@/components/charts/composed-featured";
import {
  CURVES,
  curveFactory,
  fadeEdgesValue,
} from "@/components/docs/customize/curves";
import { useCustomize } from "@/components/docs/customize/customize-context";
import { CustomizePanel } from "@/components/docs/customize/customize-panel";
import { jsx, prop, snippet } from "@/components/docs/customize/snippet";
import type { CustomizeControl } from "@/components/docs/customize/types";

const BAR_FILL = "color-mix(in oklch, var(--chart-3) 30%, transparent)";
const POINT_FILL = "color-mix(in oklch, var(--chart-2) 75%, transparent)";

const DEFAULTS = {
  stroke: "var(--chart-1)",
  curve: "catmullRom",
  strokeWidth: 2.5,
  fadeEdges: "both",
  showBand: true,
  bandFillType: "gradient",
  fillOpacity: 0.22,
  showPoints: true,
  showBars: true,
  composedBarRadius: 3,
  gridHorizontal: true,
  gridVertical: false,
  showTooltipDatePill: true,
  showCrosshair: true,
  showTooltipDots: true,
  animationDuration: 1100,
};

type Values = typeof DEFAULTS;

/** The hero's Catmull–Rom uses a softer alpha than d3's default 0.5. */
const featuredCurve = curveCatmullRom.alpha(0.42);

function curveFor(id: string) {
  return id === "catmullRom" ? featuredCurve : curveFactory(id);
}

/** `curve={…}` for Line/Band (both default to curveNatural). */
function curveAttr(id: string) {
  if (id === "natural") {
    return null;
  }
  if (id === "catmullRom") {
    return "curve={curveCatmullRom.alpha(0.42)}";
  }
  return `curve={${CURVES[id]?.name ?? "curveNatural"}}`;
}

function curveImportLine(id: string) {
  if (id === "natural") {
    return null;
  }
  return `import { ${CURVES[id]?.name ?? "curveNatural"} } from "d3-shape";`;
}

export function ComposedChartCustomizePreview() {
  const { values, replay } = useCustomize(DEFAULTS);
  const curve = curveFor(values.curve);
  return (
    <div className="w-full">
      <ComposedChart
        animationDuration={values.animationDuration}
        aspectRatio="2 / 1"
        data={composedFeaturedChartData}
        key={replay}
        maxBarSize={14}
        xDataKey="date"
        yDomains={COMPOSED_FEATURED_Y_DOMAINS}
      >
        {values.gridHorizontal || values.gridVertical ? (
          <Grid
            horizontal={values.gridHorizontal}
            vertical={values.gridVertical}
          />
        ) : null}
        {values.showBars ? (
          <SeriesBar
            dataKey="orders"
            fadedOpacity={0.5}
            fill={BAR_FILL}
            radius={values.composedBarRadius}
            stroke="var(--chart-3)"
            yAxisId="orders"
          />
        ) : null}
        {values.showBand ? (
          <Band
            curve={curve}
            fill={values.stroke}
            fillOpacity={values.fillOpacity}
            fillType={values.bandFillType as "solid" | "gradient" | "pattern"}
            label="Expected"
            lowerKey="low"
            strokeDasharray="3,4"
            strokeOpacity={0.5}
            upperKey="high"
          />
        ) : null}
        {values.showPoints ? (
          <Scatter dataKey="revenue" fill={POINT_FILL} radius={3.5} />
        ) : null}
        <Line
          curve={curve}
          dataKey="trend"
          fadeEdges={fadeEdgesValue(values.fadeEdges)}
          stroke={values.stroke}
          strokeWidth={values.strokeWidth}
        />
        <ChartTooltip
          showCrosshair={values.showCrosshair}
          showDatePill={values.showTooltipDatePill}
          showDots={values.showTooltipDots}
        />
        <XAxis numTicks={6} />
      </ComposedChart>
    </div>
  );
}

const Y_DOMAINS_CODE = `const yDomains = {
  orders: ([, max]) => [0, max * 3], // bars in the bottom third
  left: [minValue - range * 0.6, maxValue + range * 0.05], // band + points above them
};`;

function composedSnippet(values: Values) {
  const grid = values.gridHorizontal || values.gridVertical;
  const chart = jsx(
    "ComposedChart",
    [
      "data={data}",
      'aspectRatio="2 / 1"',
      "maxBarSize={14}",
      "yDomains={yDomains}",
      prop("animationDuration", values.animationDuration, 1100),
    ],
    [
      grid &&
        jsx("Grid", [
          prop("horizontal", values.gridHorizontal),
          prop("vertical", values.gridVertical, false),
        ]),
      values.showBars &&
        jsx("SeriesBar", [
          'dataKey="orders"',
          prop("fill", BAR_FILL),
          'stroke="var(--chart-3)"',
          prop("radius", values.composedBarRadius, 0),
          'yAxisId="orders"',
        ]),
      values.showBand &&
        jsx("Band", [
          'upperKey="high"',
          'lowerKey="low"',
          'label="Expected"',
          curveAttr(values.curve),
          prop("fill", values.stroke, "var(--chart-line-primary)"),
          prop("fillType", values.bandFillType, "solid"),
          prop("fillOpacity", values.fillOpacity, 0.15),
          'strokeDasharray="3,4"',
          "strokeOpacity={0.5}",
        ]),
      values.showPoints &&
        jsx("Scatter", [
          'dataKey="revenue"',
          prop("fill", POINT_FILL),
          "radius={3.5}",
        ]),
      jsx("Line", [
        'dataKey="trend"',
        curveAttr(values.curve),
        prop("stroke", values.stroke, "var(--chart-line-primary)"),
        prop("strokeWidth", values.strokeWidth, 2.5),
        values.fadeEdges === "both"
          ? null
          : `fadeEdges={${JSON.stringify(fadeEdgesValue(values.fadeEdges))}}`,
      ]),
      jsx("ChartTooltip", [
        prop("showDatePill", values.showTooltipDatePill, true),
        prop("showCrosshair", values.showCrosshair, true),
        prop("showDots", values.showTooltipDots, true),
      ]),
      "<XAxis numTicks={6} />",
    ]
  );
  return snippet(
    [
      "ComposedChart",
      grid && "Grid",
      values.showBars && "SeriesBar",
      values.showBand && "Band",
      values.showPoints && "Scatter",
      "Line",
      "ChartTooltip",
      "XAxis",
    ],
    `${Y_DOMAINS_CODE}\n\n${chart}`,
    { extraImports: [curveImportLine(values.curve)] }
  );
}

export function ComposedChartCustomizeControls({
  controls,
}: {
  controls: CustomizeControl[];
}) {
  return (
    <CustomizePanel
      code={composedSnippet}
      controls={controls}
      defaults={DEFAULTS}
    />
  );
}

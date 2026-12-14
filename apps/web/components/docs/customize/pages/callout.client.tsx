"use client";

import {
  Area,
  AreaChart,
  ChartCallout,
  type ChartCalloutDirection,
  type ChartCalloutMarker,
  ChartTooltip,
  Grid,
  XAxis,
} from "@bklitui/ui/charts";
import { curveMonotoneX } from "d3-shape";
import { calloutDemoData } from "@/components/docs/callout-demo";
import { useCustomize } from "@/components/docs/customize/customize-context";
import { CustomizePanel } from "@/components/docs/customize/customize-panel";
import { jsx, prop, snippet } from "@/components/docs/customize/snippet";
import type { CustomizeControl } from "@/components/docs/customize/types";

const MARGIN = { top: 48, right: 24, bottom: 32, left: 24 };
const LAST_INDEX = calloutDemoData.length - 1;
const LAST = calloutDemoData[LAST_INDEX];
const DEC_2025_INDEX = 11;

const MONTH = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric",
});

function labelFor(row: (typeof calloutDemoData)[number]) {
  return `${MONTH.format(row.date)} · ${Math.round(row.deployments)}M`;
}

const DEFAULTS = {
  calloutPosition: Math.round((DEC_2025_INDEX / LAST_INDEX) * 100) / 100,
  calloutDirection: "up-left",
  calloutColor: "currentColor",
  calloutLength: 28,
  calloutShelf: 0,
  calloutMarker: "square",
  calloutFilled: false,
  calloutMarkerSize: 7,
  calloutFontSize: 11,
  calloutDashed: false,
  calloutShowEnd: true,
};

type Values = typeof DEFAULTS;

function pointAt(position: number) {
  const index = Math.round(Math.min(1, Math.max(0, position)) * LAST_INDEX);
  // Indices are clamped to the data, so the row always exists.
  return calloutDemoData[index] as (typeof calloutDemoData)[number];
}

/** Style shared by both callouts. */
function styleProps(values: Values) {
  return {
    color: values.calloutColor,
    length: values.calloutLength,
    shelf: values.calloutShelf,
    marker: values.calloutMarker as ChartCalloutMarker,
    markerSize: values.calloutMarkerSize,
    fontSize: values.calloutFontSize,
    strokeDasharray: values.calloutDashed ? "3 3" : undefined,
  };
}

export function CalloutCustomizePreview() {
  const { values, replay } = useCustomize(DEFAULTS);
  const point = pointAt(values.calloutPosition);
  const style = styleProps(values);
  return (
    <div className="w-full text-foreground">
      <AreaChart data={calloutDemoData} key={replay} margin={MARGIN}>
        <Grid horizontal />
        <Area
          curve={curveMonotoneX}
          dataKey="deployments"
          fill="var(--chart-1)"
          stroke="var(--chart-1)"
        />
        <ChartCallout
          dataKey="deployments"
          direction={values.calloutDirection as ChartCalloutDirection}
          filled={values.calloutFilled}
          label={labelFor(point)}
          x={point.date}
          {...style}
        />
        {values.calloutShowEnd && LAST ? (
          <ChartCallout
            dataKey="deployments"
            direction="left"
            filled
            label={labelFor(LAST)}
            x={LAST.date}
            {...style}
          />
        ) : null}
        <XAxis />
        <ChartTooltip />
      </AreaChart>
    </div>
  );
}

function dateExpr(date: Date) {
  return `x={new Date(${date.getFullYear()}, ${date.getMonth()}, ${date.getDate()})}`;
}

function calloutSnippet(values: Values) {
  const point = pointAt(values.calloutPosition);
  const s = styleProps(values);
  const style = [
    prop("color", s.color, "currentColor"),
    prop("length", s.length, 28),
    prop("shelf", s.shelf, 0),
    prop("marker", s.marker, "square"),
    s.marker === "none" ? null : prop("markerSize", s.markerSize, 7),
    prop("fontSize", s.fontSize, 11),
    prop("strokeDasharray", s.strokeDasharray),
  ];
  const first = jsx("ChartCallout", [
    'dataKey="deployments"',
    prop("label", labelFor(point)),
    dateExpr(point.date),
    prop("direction", values.calloutDirection, "up-left"),
    s.marker === "none" ? null : prop("filled", values.calloutFilled, false),
    ...style,
  ]);
  const end =
    values.calloutShowEnd &&
    LAST &&
    jsx("ChartCallout", [
      'dataKey="deployments"',
      'direction="left"',
      s.marker === "none" ? null : "filled",
      prop("label", labelFor(LAST)),
      dateExpr(LAST.date),
      ...style,
    ]);
  return snippet(
    ["AreaChart", "Grid", "Area", "ChartCallout", "XAxis", "ChartTooltip"],
    jsx(
      "AreaChart",
      ["data={data}", "margin={{ top: 48, right: 24, bottom: 32, left: 24 }}"],
      [
        "<Grid horizontal />",
        jsx("Area", [
          "curve={curveMonotoneX}",
          'dataKey="deployments"',
          'fill="var(--chart-1)"',
          'stroke="var(--chart-1)"',
        ]),
        first,
        end,
        "<XAxis />",
        "<ChartTooltip />",
      ]
    ),
    { extraImports: ['import { curveMonotoneX } from "d3-shape";'] }
  );
}

export function CalloutCustomizeControls({
  controls,
}: {
  controls: CustomizeControl[];
}) {
  return (
    <CustomizePanel
      code={calloutSnippet}
      controls={controls}
      defaults={DEFAULTS}
    />
  );
}

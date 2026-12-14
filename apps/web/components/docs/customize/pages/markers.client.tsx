"use client";

import {
  Area,
  AreaChart,
  type ChartMarker,
  ChartMarkers,
  ChartTooltip,
  Grid,
  Line,
  LineChart,
  XAxis,
} from "@bklitui/ui/charts";
import { useCustomize } from "@/components/docs/customize/customize-context";
import { CustomizePanel } from "@/components/docs/customize/customize-panel";
import { jsx, prop, snippet } from "@/components/docs/customize/snippet";
import type { CustomizeControl } from "@/components/docs/customize/types";
import { MarkerContentDemo } from "@/components/docs/marker-content-demo";
import { richMarkers } from "@/components/docs/markers-demo";

const DAY_MS = 24 * 60 * 60 * 1000;
const START = new Date(2024, 0, 1).getTime();

/** Same series as `MarkersDemo`. */
const chartData = Array.from({ length: 14 }, (_, i) => ({
  date: new Date(START + i * DAY_MS),
  value: Math.floor(
    1200 + i * 55 + Math.sin(i / 1.6) * 260 + Math.cos(i / 0.9) * 90
  ),
}));

/** The rich markers moved onto their own days, so none of them group. */
const SPREAD_DAYS = [2, 5, 7, 9, 11];
const spreadMarkers: ChartMarker[] = richMarkers.map((marker, i) => ({
  ...marker,
  date: new Date(START + (SPREAD_DAYS[i] ?? i) * DAY_MS),
}));

const DEFAULTS = {
  chart: "line",
  grouping: "grouped",
  size: 28,
  showLines: true,
  color: "default",
  animate: true,
  tooltipMarkers: true,
};

type Values = typeof DEFAULTS;

const COLOR_OPTIONS = [
  {
    value: "default",
    label: "Default",
    colors: ["var(--chart-marker-background)"],
  },
  { value: "var(--chart-1)", label: "Chart 1", colors: ["var(--chart-1)"] },
  { value: "var(--chart-2)", label: "Chart 2", colors: ["var(--chart-2)"] },
  { value: "var(--chart-3)", label: "Chart 3", colors: ["var(--chart-3)"] },
  { value: "var(--chart-4)", label: "Chart 4", colors: ["var(--chart-4)"] },
  { value: "var(--chart-5)", label: "Chart 5", colors: ["var(--chart-5)"] },
] as const;

function markerItems(values: Values) {
  const base = values.grouping === "spread" ? spreadMarkers : richMarkers;
  if (values.color === "default") {
    return base;
  }
  return base.map((marker) => ({ ...marker, color: values.color }));
}

export function MarkersCustomizePreview() {
  const { values, replay } = useCustomize(DEFAULTS);
  const items = markerItems(values);
  const layers = (
    <>
      <Grid horizontal />
      {values.chart === "area" ? (
        <Area
          dataKey="value"
          fill="var(--chart-line-primary)"
          fillOpacity={0.15}
          strokeWidth={2}
        />
      ) : (
        <Line dataKey="value" strokeWidth={2} />
      )}
      <ChartMarkers
        animate={values.animate}
        items={items}
        showLines={values.showLines}
        size={values.size}
      />
      <XAxis />
      <ChartTooltip>
        {values.tooltipMarkers ? <MarkerContentDemo markers={items} /> : null}
      </ChartTooltip>
    </>
  );
  return (
    <div className="w-full">
      {values.chart === "area" ? (
        <AreaChart data={chartData} key={replay}>
          {layers}
        </AreaChart>
      ) : (
        <LineChart data={chartData} key={replay}>
          {layers}
        </LineChart>
      )}
    </div>
  );
}

const MARKER_CONTENT_HELPER = `// Lists the hovered date's markers inside the tooltip panel
function MarkerContent({ markers }: { markers: ChartMarker[] }) {
  const activeMarkers = useActiveMarkers(markers);
  if (activeMarkers.length === 0) return null;
  return <MarkerTooltipContent markers={activeMarkers} />;
}`;

function markersSnippet(values: Values) {
  const area = values.chart === "area";
  const root = area ? "AreaChart" : "LineChart";
  const markersArg =
    values.color === "default"
      ? "items={markers}"
      : `items={markers.map((m) => ({ ...m, color: "${values.color}" }))}`;
  const body = jsx(
    root,
    ["data={data}"],
    [
      "<Grid horizontal />",
      area
        ? '<Area dataKey="value" fill="var(--chart-line-primary)" fillOpacity={0.15} strokeWidth={2} />'
        : '<Line dataKey="value" strokeWidth={2} />',
      jsx("ChartMarkers", [
        markersArg,
        prop("size", values.size, 28),
        prop("showLines", values.showLines, true),
        prop("animate", values.animate, true),
      ]),
      "<XAxis />",
      values.tooltipMarkers
        ? jsx("ChartTooltip", [], ["<MarkerContent markers={markers} />"])
        : "<ChartTooltip />",
    ]
  );
  return snippet(
    [
      root,
      area ? "Area" : "Line",
      "Grid",
      "XAxis",
      "ChartMarkers",
      "ChartTooltip",
      "type ChartMarker",
      values.tooltipMarkers && "MarkerTooltipContent",
      values.tooltipMarkers && "useActiveMarkers",
    ],
    values.tooltipMarkers ? `${MARKER_CONTENT_HELPER}\n\n${body}` : body
  );
}

const CONTROLS: CustomizeControl[] = [
  {
    type: "segmented",
    key: "chart",
    label: "Chart",
    options: [
      { value: "line", label: "Line" },
      { value: "area", label: "Area" },
    ],
  },
  {
    type: "segmented",
    key: "grouping",
    label: "Same-day markers",
    options: [
      { value: "grouped", label: "Grouped" },
      { value: "spread", label: "Spread out" },
    ],
  },
  {
    type: "slider",
    key: "size",
    label: "Size",
    min: 20,
    max: 36,
    step: 1,
    suffix: "px",
  },
  {
    type: "color",
    key: "color",
    label: "Badge colour",
    options: COLOR_OPTIONS,
  },
  { type: "toggle", key: "showLines", label: "Guide lines" },
  { type: "toggle", key: "tooltipMarkers", label: "Markers in panel" },
  { type: "toggle", key: "animate", label: "Enter animation" },
];

export function MarkersCustomize() {
  return (
    <CustomizePanel
      code={markersSnippet}
      controls={CONTROLS}
      defaults={DEFAULTS}
    />
  );
}

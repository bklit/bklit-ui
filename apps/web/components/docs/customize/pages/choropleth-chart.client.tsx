"use client";

import {
  ChoroplethChart,
  ChoroplethDotGrid,
  ChoroplethFeatureComponent,
  ChoroplethGraticule,
  ChoroplethMarker,
  type ChoroplethMarkerPulse,
  type ChoroplethPerspective,
  ChoroplethTooltip,
} from "@bklitui/ui/charts";
import {
  getVisitorColor,
  getVisitorValue,
  PreviewZoomControls,
} from "@/components/docs/choropleth-demo";
import { useCustomize } from "@/components/docs/customize/customize-context";
import { CustomizePanel } from "@/components/docs/customize/customize-panel";
import { jsx, prop, snippet } from "@/components/docs/customize/snippet";
import type { CustomizeControl } from "@/components/docs/customize/types";
import { useWorldDataStandalone } from "@/components/docs/use-world-data";

const MARKERS: { label: string; coordinates: [number, number] }[] = [
  { label: "London", coordinates: [-0.13, 51.51] },
  { label: "New York", coordinates: [-74.01, 40.71] },
  { label: "Tokyo", coordinates: [139.69, 35.69] },
  { label: "São Paulo", coordinates: [-46.63, -23.55] },
  { label: "Sydney", coordinates: [151.21, -33.87] },
];

const DEFAULTS = {
  choroplethRender: "fill",
  fill: "var(--chart-scale-03)",
  choroplethAnalytics: false,
  choroplethFeatureStroke: "var(--background)",
  choroplethFeatureStrokeWidth: 0.5,
  choroplethFeatureFadedOpacity: 0.4,
  showGraticule: false,
  choroplethShowMarkers: false,
  choroplethMarkerSize: 9,
  choroplethMarkerPulse: "hover",
  zoomEnabled: true,
  choroplethClickZoom: false,
  choroplethOverviewView: "flat",
  choroplethOverviewYaw: 18,
  choroplethOverviewTilt: 0,
};

type Values = typeof DEFAULTS;

const GRATICULE_STROKE = "var(--chart-grid)";

function perspectiveOf(values: Values): ChoroplethPerspective | undefined {
  if (values.choroplethOverviewView === "flat") {
    return;
  }
  return {
    overview: {
      view: values.choroplethOverviewView as "west" | "east" | "pointer",
      yaw: values.choroplethOverviewYaw,
      tilt: values.choroplethOverviewTilt,
    },
  };
}

export function ChoroplethChartCustomizePreview() {
  const { values, replay } = useCustomize(DEFAULTS);
  const { worldData, isLoading } = useWorldDataStandalone();

  if (isLoading || !worldData) {
    return (
      <div className="flex h-full min-h-[300px] w-full items-center justify-center">
        <div
          className={
            isLoading
              ? "animate-pulse text-muted-foreground"
              : "text-destructive"
          }
        >
          {isLoading ? "Loading map data..." : "Failed to load map data"}
        </div>
      </div>
    );
  }

  const color = values.choroplethAnalytics
    ? { getFeatureColor: getVisitorColor }
    : { fill: values.fill };
  const dots = values.choroplethRender === "dots";

  return (
    <div className="w-full">
      <ChoroplethChart
        aspectRatio="16 / 9"
        clickToZoom={values.choroplethClickZoom}
        data={worldData}
        key={replay}
        perspective={perspectiveOf(values)}
        zoomEnabled={values.zoomEnabled}
      >
        {values.showGraticule ? (
          <ChoroplethGraticule stroke={GRATICULE_STROKE} />
        ) : null}
        {dots ? (
          <ChoroplethDotGrid
            {...color}
            fadedOpacity={values.choroplethFeatureFadedOpacity}
          />
        ) : (
          <ChoroplethFeatureComponent
            {...color}
            fadedOpacity={values.choroplethFeatureFadedOpacity}
            stroke={values.choroplethFeatureStroke}
            strokeWidth={values.choroplethFeatureStrokeWidth}
          />
        )}
        {values.choroplethShowMarkers
          ? MARKERS.map((marker) => (
              <ChoroplethMarker
                coordinates={marker.coordinates}
                key={marker.label}
                label={marker.label}
                pulse={values.choroplethMarkerPulse as ChoroplethMarkerPulse}
                size={values.choroplethMarkerSize}
              />
            ))
          : null}
        <ChoroplethTooltip
          getFeatureValue={
            values.choroplethAnalytics ? getVisitorValue : undefined
          }
          valueLabel={
            values.choroplethAnalytics ? "Unique Visitors" : undefined
          }
        />
        <PreviewZoomControls />
      </ChoroplethChart>
    </div>
  );
}

function choroplethSnippet(values: Values) {
  const dots = values.choroplethRender === "dots";
  const analytics = values.choroplethAnalytics;
  const colorProp = analytics
    ? "getFeatureColor={getColor}"
    : prop("fill", values.fill);
  const perspective = perspectiveOf(values);
  const featureProps = [
    colorProp,
    dots
      ? null
      : prop("stroke", values.choroplethFeatureStroke, "var(--background)"),
    dots ? null : prop("strokeWidth", values.choroplethFeatureStrokeWidth, 0.5),
    prop("fadedOpacity", values.choroplethFeatureFadedOpacity, 0.4),
  ];
  const markerAttrs = [
    "coordinates={marker.coordinates}",
    "key={marker.label}",
    "label={marker.label}",
    prop("pulse", values.choroplethMarkerPulse, "hover"),
    prop("size", values.choroplethMarkerSize, 9),
  ];
  const body = jsx(
    "ChoroplethChart",
    [
      "data={data}",
      prop("zoomEnabled", values.zoomEnabled, false),
      prop("clickToZoom", values.choroplethClickZoom, false),
      perspective?.overview
        ? `perspective={{ overview: { view: "${perspective.overview.view}", yaw: ${perspective.overview.yaw}, tilt: ${perspective.overview.tilt} } }}`
        : null,
    ],
    [
      values.showGraticule &&
        jsx("ChoroplethGraticule", [prop("stroke", GRATICULE_STROKE)]),
      jsx(
        dots ? "ChoroplethDotGrid" : "ChoroplethFeatureComponent",
        featureProps
      ),
      values.choroplethShowMarkers &&
        `{markers.map((marker) => (\n${jsx("ChoroplethMarker", markerAttrs)
          .split("\n")
          .map((line) => `  ${line}`)
          .join("\n")}\n))}`,
      jsx("ChoroplethTooltip", [
        analytics ? "getFeatureValue={getValue}" : null,
        analytics ? prop("valueLabel", "Unique Visitors") : null,
      ]),
    ]
  );
  return snippet(
    [
      "ChoroplethChart",
      values.showGraticule && "ChoroplethGraticule",
      dots ? "ChoroplethDotGrid" : "ChoroplethFeatureComponent",
      values.choroplethShowMarkers && "ChoroplethMarker",
      "ChoroplethTooltip",
    ],
    body
  );
}

export function ChoroplethChartCustomizeControls({
  controls,
}: {
  controls: CustomizeControl[];
}) {
  return (
    <CustomizePanel
      code={choroplethSnippet}
      controls={controls}
      defaults={DEFAULTS}
    />
  );
}

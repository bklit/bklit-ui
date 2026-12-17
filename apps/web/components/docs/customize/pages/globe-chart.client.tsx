"use client";

import {
  GlobeChart,
  GlobeFeature,
  type GlobeFeatureData,
  type GlobeFlatProjection,
  GlobeGraticule,
  GlobeMarker,
  type GlobeMarkerPulse,
  type GlobeMorph,
  type GlobePatternStyle,
  GlobeSphere,
  GlobeTooltip,
  type GlobeView,
  GlobeViewToggle,
  GlobeZoomControls,
} from "@bklitui/ui/charts";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useCustomize } from "@/components/docs/customize/customize-context";
import { CustomizePanel } from "@/components/docs/customize/customize-panel";
import { jsx, prop, snippet } from "@/components/docs/customize/snippet";
import type { CustomizeControl } from "@/components/docs/customize/types";
import {
  countryVisitors,
  GLOBE_SAMPLE_CITIES,
  VISITOR_BUCKET_COLORS,
  visitorScale,
} from "@/components/docs/globe-sample-data";
import { useWorldDataStandalone } from "@/components/docs/use-world-data";

/** The preview's starting look — the lab config the globe was tuned with. */
const DEFAULTS = {
  view: "globe",
  flatProjection: "equirectangular",
  morph: "blend",
  autoRotate: 4,
  globeSize: 0.9,
  draggable: true,
  clickToZoom: true,
  zoomEnabled: false,
  showViewToggle: true,
  showZoomControls: true,
  visitorScale: true,
  fill: "var(--chart-scale-03)",
  pattern: "diagonal",
  patternSpacing: 1,
  strokeWidth: 0.5,
  fadedOpacity: 0.4,
  showMarkers: true,
  markerSize: 6,
  markerPulse: "onChange",
  markerLabels: false,
  showGraticule: false,
  showSphere: true,
};

type Values = typeof DEFAULTS;

/** Chart defaults, so the snippet only spells out what changed. */
const CHART_DEFAULTS = {
  flatProjection: "equirectangular",
  morph: "blend",
  globeSize: 0.9,
  patternSpacing: 2,
  strokeWidth: 0.5,
  fadedOpacity: 0.4,
  markerSize: 6,
  markerPulse: "hover",
};

const nameOf = (feature: GlobeFeatureData) =>
  String(feature.properties?.name ?? "");

const compact = new Intl.NumberFormat("en", { notation: "compact" });

/** Legend swatch for no-data regions: muted fill with the diagonal hatch. */
const NO_DATA_SWATCH =
  "repeating-linear-gradient(135deg, color-mix(in oklab, var(--muted-foreground) 55%, transparent) 0 1px, var(--muted) 1px 3px)";

type City = (typeof GLOBE_SAMPLE_CITIES)[number];

/** A few cities gain or lose a user every beat, like live analytics. */
function useLiveCities(enabled: boolean) {
  const [cities, setCities] = useState<readonly City[]>(GLOBE_SAMPLE_CITIES);
  useEffect(() => {
    if (!enabled) {
      return;
    }
    const id = window.setInterval(() => {
      setCities((prev) =>
        prev.map((city) => {
          if (Math.random() > 0.08) {
            return city;
          }
          const up = Math.random() < 0.6;
          return { ...city, users: Math.max(1, city.users + (up ? 1 : -1)) };
        })
      );
    }, 1200);
    return () => window.clearInterval(id);
  }, [enabled]);
  return cities;
}

function VisitorLegend({ thresholds }: { thresholds: readonly number[] }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-[11px] text-muted-foreground">
      <span>Visitors (30d)</span>
      {VISITOR_BUCKET_COLORS.map((color, bucket) => {
        const lo = bucket === 0 ? 0 : (thresholds[bucket - 1] ?? 0);
        const hi = thresholds[bucket];
        return (
          <span className="flex items-center gap-1" key={color}>
            <span
              aria-hidden="true"
              className="size-2.5 rounded-[3px]"
              style={{ background: color }}
            />
            <span className="font-mono tabular-nums">
              {hi === undefined
                ? `${compact.format(lo)}+`
                : `${compact.format(lo)}–${compact.format(hi)}`}
            </span>
          </span>
        );
      })}
      <span className="flex items-center gap-1">
        <span
          aria-hidden="true"
          className="size-2.5 rounded-[3px]"
          style={{ background: NO_DATA_SWATCH }}
        />
        <span>No data</span>
      </span>
    </div>
  );
}

export function GlobeChartCustomizePreview() {
  const { values, setValue, replay } = useCustomize(DEFAULTS);
  const { worldData, isLoading } = useWorldDataStandalone();
  const live = values.showMarkers && values.markerPulse === "onChange";
  const cities = useLiveCities(live);

  const scale = useMemo(
    () => visitorScale(worldData?.features.map(nameOf) ?? []),
    [worldData]
  );
  const getFeatureColor = useCallback(
    (feature: GlobeFeatureData) =>
      scale.colorFor(countryVisitors(nameOf(feature))),
    [scale]
  );
  const getFeaturePattern = useCallback(
    (feature: GlobeFeatureData) => countryVisitors(nameOf(feature)) === null,
    []
  );
  const getFeatureValue = useCallback(
    (feature: GlobeFeatureData) =>
      countryVisitors(nameOf(feature)) ?? undefined,
    []
  );
  const onViewChange = useCallback(
    (view: GlobeView) => setValue("view", view),
    [setValue]
  );

  if (isLoading || !worldData) {
    return (
      <div className="flex aspect-video w-full items-center justify-center">
        <div
          className={
            isLoading
              ? "animate-pulse text-muted-foreground text-sm"
              : "text-destructive text-sm"
          }
        >
          {isLoading ? "Loading map data..." : "Failed to load map data"}
        </div>
      </div>
    );
  }

  const patterned = values.pattern !== "none";

  return (
    <div className="flex w-full flex-col gap-3">
      <GlobeChart
        autoRotate={values.autoRotate > 0 ? values.autoRotate : false}
        clickToZoom={values.clickToZoom}
        data={worldData}
        draggable={values.draggable}
        flatProjection={values.flatProjection as GlobeFlatProjection}
        globeSize={values.globeSize}
        key={replay}
        morph={values.morph as GlobeMorph}
        onViewChange={onViewChange}
        view={values.view as GlobeView}
        zoomEnabled={values.zoomEnabled}
      >
        {values.showSphere ? <GlobeSphere /> : null}
        {values.showGraticule ? <GlobeGraticule /> : null}
        <GlobeFeature
          fadedOpacity={values.fadedOpacity}
          strokeWidth={values.strokeWidth}
          {...(values.visitorScale
            ? { getFeatureColor }
            : { fill: values.fill })}
          {...(patterned && values.visitorScale
            ? {
                getFeaturePattern,
                pattern: values.pattern as GlobePatternStyle,
                patternSpacing: values.patternSpacing,
              }
            : {})}
        />
        {values.showMarkers
          ? cities.map((city) => (
              <GlobeMarker
                coordinates={city.coordinates}
                id={city.id}
                key={city.id}
                label={city.name}
                pulse={values.markerPulse as GlobeMarkerPulse}
                showLabel={values.markerLabels}
                size={values.markerSize}
                value={city.users}
              />
            ))
          : null}
        <GlobeTooltip
          getFeatureValue={values.visitorScale ? getFeatureValue : undefined}
          markerValueLabel="Online now"
          valueLabel="Visitors"
        />
        {values.showViewToggle ? <GlobeViewToggle /> : null}
        {values.showZoomControls ? <GlobeZoomControls /> : null}
      </GlobeChart>
      {values.visitorScale ? (
        <VisitorLegend thresholds={scale.thresholds} />
      ) : null}
    </div>
  );
}

/** Declarations the analytics snippet uses (visitor data + colour scale). */
const ANALYTICS_PREAMBLE = `// 30-day visitors per country; countries left out are drawn hatched
const visitors: Record<string, number> = {
  "United States of America": 18_400,
  "United Kingdom": 5_500,
  Germany: 4_200,
  // …one entry per country you have data for
};

const valueOf = (feature: GlobeFeatureData): number | null =>
  visitors[String(feature.properties.name)] ?? null;

function colorFor(feature: GlobeFeatureData) {
  const value = valueOf(feature);
  if (value === null) return "var(--muted)";
  if (value >= 10_000) return "var(--chart-scale-05)";
  if (value >= 4_000) return "var(--chart-scale-04)";
  if (value >= 2_000) return "var(--chart-scale-03)";
  if (value >= 500) return "var(--chart-scale-02)";
  return "var(--chart-scale-01)";
}`;

/** Where `data` / `cities` come from, plus the analytics declarations. */
function snippetPreamble(values: Values) {
  const notes = [
    "// data: a GeoJSON FeatureCollection of countries (e.g. from TopoJSON)",
    values.showMarkers &&
      "// cities: { id: string; name: string; coordinates: [number, number]; users: number }[]",
  ]
    .filter(Boolean)
    .join("\n");
  return [notes, values.visitorScale && ANALYTICS_PREAMBLE]
    .filter(Boolean)
    .join("\n\n");
}

function featureSnippet(values: Values) {
  const analytics = values.visitorScale;
  const patterned = analytics && values.pattern !== "none";
  return jsx("GlobeFeature", [
    analytics ? "getFeatureColor={colorFor}" : prop("fill", values.fill),
    patterned
      ? "getFeaturePattern={(feature) => valueOf(feature) === null}"
      : null,
    patterned ? prop("pattern", values.pattern, "diagonal") : null,
    patterned
      ? prop(
          "patternSpacing",
          values.patternSpacing,
          CHART_DEFAULTS.patternSpacing
        )
      : null,
    prop("strokeWidth", values.strokeWidth, CHART_DEFAULTS.strokeWidth),
    prop("fadedOpacity", values.fadedOpacity, CHART_DEFAULTS.fadedOpacity),
  ]);
}

function globeSnippet(values: Values) {
  const analytics = values.visitorScale;
  const markerAttrs = [
    "coordinates={city.coordinates}",
    "key={city.id}",
    "label={city.name}",
    "value={city.users}",
    prop("size", values.markerSize, CHART_DEFAULTS.markerSize),
    prop("pulse", values.markerPulse, CHART_DEFAULTS.markerPulse),
    prop("showLabel", values.markerLabels, false),
  ];
  const markers = `{cities.map((city) => (\n${jsx("GlobeMarker", markerAttrs)
    .split("\n")
    .map((line) => `  ${line}`)
    .join("\n")}\n))}`;

  const body = jsx(
    "GlobeChart",
    [
      "data={data}",
      values.view === "flat" ? prop("defaultView", "flat") : null,
      prop(
        "flatProjection",
        values.flatProjection,
        CHART_DEFAULTS.flatProjection
      ),
      prop("morph", values.morph, CHART_DEFAULTS.morph),
      values.autoRotate > 0 ? prop("autoRotate", values.autoRotate) : null,
      prop("globeSize", values.globeSize, CHART_DEFAULTS.globeSize),
      prop("draggable", values.draggable, true),
      prop("clickToZoom", values.clickToZoom, false),
      prop("zoomEnabled", values.zoomEnabled, false),
    ],
    [
      values.showSphere && "<GlobeSphere />",
      values.showGraticule && "<GlobeGraticule />",
      featureSnippet(values),
      values.showMarkers && markers,
      jsx("GlobeTooltip", [
        analytics
          ? "getFeatureValue={(feature) => valueOf(feature) ?? undefined}"
          : null,
        analytics ? prop("valueLabel", "Visitors") : null,
        values.showMarkers ? prop("markerValueLabel", "Online now") : null,
      ]),
      values.showViewToggle && "<GlobeViewToggle />",
      values.showZoomControls && "<GlobeZoomControls />",
    ]
  );

  const code = [snippetPreamble(values), body].filter(Boolean).join("\n\n");

  return snippet(
    [
      "GlobeChart",
      analytics && "type GlobeFeatureData",
      values.showSphere && "GlobeSphere",
      values.showGraticule && "GlobeGraticule",
      "GlobeFeature",
      values.showMarkers && "GlobeMarker",
      "GlobeTooltip",
      values.showViewToggle && "GlobeViewToggle",
      values.showZoomControls && "GlobeZoomControls",
    ],
    code
  );
}

export function GlobeChartCustomizeControls({
  controls,
}: {
  controls: CustomizeControl[];
}) {
  return (
    <CustomizePanel
      code={globeSnippet}
      controls={controls}
      defaults={DEFAULTS}
    />
  );
}

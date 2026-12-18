"use client";

import {
  GlobeChart,
  GlobeFeature,
  type GlobeFeatureData,
  type GlobeFlatProjection,
  GlobeGraticule,
  GlobeMarker,
  GlobeSphere,
  GlobeTooltip,
  GlobeViewToggle,
  GlobeZoomControls,
  useStaticChartPreview,
} from "@bklitui/ui/charts";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useChartPreviewOffscreen } from "@/components/charts/chart-preview-gate";
import {
  countryVisitors,
  GLOBE_SAMPLE_CITIES,
  type GlobeSampleCity,
  VISITOR_BUCKET_COLORS,
  type VisitorScale,
  visitorScale,
} from "@/components/docs/globe-sample-data";
import { useWorldDataStandalone } from "@/components/docs/use-world-data";
import { cn } from "@/lib/utils";

/**
 * Globe Chart gallery examples (`/charts/globe-chart`). Static previews
 * (docs sidebar card, OG tiles) render inside `StaticChartPreviewProvider`:
 * there the globe holds still and the HTML overlays (view toggle, zoom
 * buttons, legend) drop out, so the snapshot is just the map.
 */

/** Gallery examples all share this frame (the placeholder is `aspect-video`). */
const ASPECT_RATIO = "16 / 9";
/**
 * The gallery frame lets `.relative.w-full` charts paint outside their box;
 * a zoomed map must stay clipped to its card.
 */
const CLIP_CLASS = "!overflow-hidden";
/** Starts over the Atlantic: the Americas and Europe both face the camera. */
const ROTATE: [number, number] = [28, -28];

const nameOf = (feature: GlobeFeatureData) =>
  String(feature.properties?.name ?? "");

const compactNumber = new Intl.NumberFormat("en", { notation: "compact" });

function GlobeLoading() {
  return (
    <div className="flex aspect-video w-full items-center justify-center">
      <div className="animate-pulse text-muted-foreground text-sm">
        Loading map…
      </div>
    </div>
  );
}

/** Quantile visitor scale for the loaded countries, plus feature accessors. */
function useVisitorFill(worldData: { features: GlobeFeatureData[] } | null) {
  const scale = useMemo(
    () => visitorScale(worldData?.features.map(nameOf) ?? []),
    [worldData]
  );
  const getFeatureColor = useCallback(
    (feature: GlobeFeatureData) =>
      scale.colorFor(countryVisitors(nameOf(feature))),
    [scale]
  );
  return { scale, getFeatureColor };
}

const hasNoData = (feature: GlobeFeatureData) =>
  countryVisitors(nameOf(feature)) === null;

const visitorsOf = (feature: GlobeFeatureData) =>
  countryVisitors(nameOf(feature)) ?? undefined;

/**
 * Simulated live traffic: every beat a few cities gain or lose a user, so
 * `pulse="onChange"` ripples. Stops while offscreen and in static previews.
 */
function useLiveCities(live: boolean): readonly GlobeSampleCity[] {
  const [cities, setCities] =
    useState<readonly GlobeSampleCity[]>(GLOBE_SAMPLE_CITIES);
  useEffect(() => {
    if (!live) {
      return;
    }
    const id = window.setInterval(() => {
      setCities((prev) =>
        prev.map((city) => {
          if (Math.random() > 0.08) {
            return city;
          }
          const delta = Math.random() < 0.6 ? 1 : -1;
          return { ...city, users: Math.max(1, city.users + delta) };
        })
      );
    }, 1200);
    return () => window.clearInterval(id);
  }, [live]);
  return cities;
}

function VisitorLegend({ scale }: { scale: VisitorScale }) {
  const { thresholds } = scale;
  return (
    <div className="pointer-events-none absolute bottom-3 left-3 z-10 flex flex-col gap-1 rounded-md border bg-background/80 px-2 py-1.5 text-[11px] backdrop-blur-sm max-sm:hidden">
      <span className="text-muted-foreground">Visitors (30d)</span>
      {VISITOR_BUCKET_COLORS.map((color, b) => {
        const lo = b === 0 ? 0 : (thresholds[b - 1] ?? 0);
        const hi = thresholds[b];
        return (
          <span className="flex items-center gap-1.5" key={color}>
            <span
              aria-hidden
              className="h-2.5 w-3.5 rounded-[2px]"
              style={{ background: color }}
            />
            <span className="font-mono tabular-nums">
              {hi === undefined
                ? `${compactNumber.format(lo)}+`
                : `${compactNumber.format(lo)}–${compactNumber.format(hi)}`}
            </span>
          </span>
        );
      })}
      <span className="flex items-center gap-1.5">
        <span
          aria-hidden
          className="h-2.5 w-3.5 rounded-[2px] bg-muted"
          style={{
            backgroundImage:
              "repeating-linear-gradient(-45deg, color-mix(in oklab, var(--muted-foreground) 45%, transparent) 0 1px, transparent 1px 3px)",
          }}
        />
        <span>No data</span>
      </span>
    </div>
  );
}

// ---------------------------------------------------------------------------
// (a) Featured: analytics globe
// ---------------------------------------------------------------------------

export const globeAnalyticsCode = `const { thresholds, colorFor } = visitorScale(countryNames); // 5 quantile buckets

<GlobeChart
  autoRotate={4}
  clickToZoom
  data={geojson}
  rotate={[28, -28]}
>
  <GlobeSphere />
  <GlobeFeature
    getFeatureColor={(feature) => colorFor(visitorsByCountry[feature.properties.name ?? ""] ?? null)}
    getFeaturePattern={(feature) => visitorsByCountry[feature.properties.name ?? ""] === undefined}
    patternSpacing={1}
  />
  {cities.map((city) => (
    <GlobeMarker
      coordinates={city.coordinates}
      id={city.id}
      key={city.id}
      label={city.name}
      pulse="onChange"
      value={city.users}
    />
  ))}
  <GlobeTooltip
    getFeatureValue={(feature) => visitorsByCountry[feature.properties.name ?? ""]}
    markerValueLabel="Online now"
    valueLabel="Visitors"
  />
  <GlobeViewToggle />
</GlobeChart>`;

export const globeCitiesSnippet = `// Live users per city: [longitude, latitude]
const cities: { id: string; name: string; coordinates: [number, number]; users: number }[] = [
  { id: "london", name: "London", coordinates: [-0.13, 51.51], users: 10 },
  { id: "new-york", name: "New York", coordinates: [-74.01, 40.71], users: 9 },
  { id: "tokyo", name: "Tokyo", coordinates: [139.69, 35.69], users: 6 },
  // …
];

// 30-day visitors per country (missing = no data, hatched)
const visitorsByCountry: Record<string, number> = {
  "United States of America": 11_340,
  "United Kingdom": 6_120,
  Germany: 4_200,
  // …
};`;

/**
 * Visitors by country on a slowly spinning globe: five quantile buckets, a
 * hatch on countries with no data, live city markers that ripple when their
 * count changes, click to fly to a country or city.
 */
export function GlobeAnalyticsExample() {
  const { worldData, isLoading } = useWorldDataStandalone();
  const staticPreview = useStaticChartPreview();
  const offscreen = useChartPreviewOffscreen();
  const cities = useLiveCities(!(staticPreview || offscreen));
  const { scale, getFeatureColor } = useVisitorFill(worldData);

  if (isLoading || !worldData) {
    return <GlobeLoading />;
  }

  return (
    <GlobeChart
      aspectRatio={ASPECT_RATIO}
      autoRotate={staticPreview ? false : 4}
      className={CLIP_CLASS}
      clickToZoom
      data={worldData}
      globeSize={staticPreview ? 0.94 : 0.9}
      rotate={ROTATE}
    >
      <GlobeSphere />
      <GlobeFeature
        getFeatureColor={getFeatureColor}
        getFeaturePattern={hasNoData}
        patternSpacing={1}
      />
      {cities.map((city) => (
        <GlobeMarker
          coordinates={city.coordinates}
          id={city.id}
          key={city.id}
          label={city.name}
          pulse="onChange"
          value={city.users}
        />
      ))}
      <GlobeTooltip
        getFeatureValue={visitorsOf}
        markerValueLabel="Online now"
        valueLabel="Visitors"
      />
      {staticPreview ? null : <GlobeViewToggle />}
      {staticPreview ? null : <VisitorLegend scale={scale} />}
    </GlobeChart>
  );
}

// ---------------------------------------------------------------------------
// (b) Unroll morph + projection switch
// ---------------------------------------------------------------------------

const UNROLL_PROJECTIONS: { value: GlobeFlatProjection; label: string }[] = [
  { value: "naturalEarth", label: "Natural Earth" },
  { value: "equalEarth", label: "Equal Earth" },
];

const CONTROL_GROUP_CLASS =
  "absolute z-10 flex rounded-full border border-border bg-background/80 p-0.5 shadow-xs backdrop-blur-sm";
const CONTROL_BUTTON_CLASS =
  "inline-flex h-7 cursor-pointer touch-manipulation items-center justify-center rounded-full px-2.5 font-medium text-[12px] outline-none transition-colors duration-150 ease-out focus-visible:outline-2 focus-visible:outline-foreground/40 focus-visible:outline-offset-2 pointer-coarse:h-9 max-sm:px-2 max-sm:text-[11px] motion-reduce:transition-none";

export const globeUnrollCode = `const [projection, setProjection] = useState<GlobeFlatProjection>("naturalEarth");

<>
  <GlobeChart
    data={geojson}
    flatProjection={projection}
    morph="unroll"
    rotate={[28, -28]}
  >
    <GlobeSphere />
    <GlobeGraticule />
    <GlobeFeature />
    <GlobeTooltip />
    <GlobeViewToggle />
  </GlobeChart>

  {/* Projection switch: "naturalEarth" | "equalEarth" | "equirectangular" | "mercator" */}
  <button onClick={() => setProjection("naturalEarth")} type="button">Natural Earth</button>
  <button onClick={() => setProjection("equalEarth")} type="button">Equal Earth</button>
</>`;

/**
 * `morph="unroll"` peels the sphere open into the flat map, to a Natural
 * Earth or Equal Earth projection. Regions cycle the chart scale colours.
 */
export function GlobeUnrollExample() {
  const { worldData, isLoading } = useWorldDataStandalone();
  const staticPreview = useStaticChartPreview();
  const [projection, setProjection] =
    useState<GlobeFlatProjection>("naturalEarth");

  if (isLoading || !worldData) {
    return <GlobeLoading />;
  }

  return (
    <GlobeChart
      aspectRatio={ASPECT_RATIO}
      className={CLIP_CLASS}
      data={worldData}
      flatProjection={projection}
      morph="unroll"
      rotate={ROTATE}
    >
      <GlobeSphere />
      <GlobeGraticule />
      <GlobeFeature />
      <GlobeTooltip />
      {staticPreview ? null : <GlobeViewToggle />}
      {staticPreview ? null : (
        <fieldset
          aria-label="Flat projection"
          className={cn(CONTROL_GROUP_CLASS, "right-3 bottom-3")}
        >
          {UNROLL_PROJECTIONS.map((option) => {
            const pressed = option.value === projection;
            return (
              <button
                aria-pressed={pressed}
                className={cn(
                  CONTROL_BUTTON_CLASS,
                  pressed
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
                key={option.value}
                onClick={() => setProjection(option.value)}
                type="button"
              >
                {option.label}
              </button>
            );
          })}
        </fieldset>
      )}
    </GlobeChart>
  );
}

// ---------------------------------------------------------------------------
// (c) Zoomable flat map
// ---------------------------------------------------------------------------

export const globeZoomCode = `<GlobeChart
  clickToZoom
  data={geojson}
  defaultView="flat"
  flatProjection="equalEarth"
  zoomEnabled
  zoomMax={8}
>
  <GlobeSphere />
  <GlobeFeature
    getFeatureColor={(feature) => colorFor(visitorsByCountry[feature.properties.name ?? ""] ?? null)}
    getFeaturePattern={(feature) => visitorsByCountry[feature.properties.name ?? ""] === undefined}
  />
  {cities.map((city) => (
    <GlobeMarker
      coordinates={city.coordinates}
      id={city.id}
      key={city.id}
      label={city.name}
      size={5}
      value={city.users}
    />
  ))}
  <GlobeTooltip getFeatureValue={(feature) => visitorsByCountry[feature.properties.name ?? ""]} valueLabel="Visitors" />
  <GlobeZoomControls />
</GlobeChart>`;

/**
 * A flat map you can zoom: Ctrl/⌘ + wheel, pinch, the zoom buttons, or click a
 * country to fit it. Drag pans; markers keep their size at any zoom.
 */
export function GlobeZoomExample() {
  const { worldData, isLoading } = useWorldDataStandalone();
  const staticPreview = useStaticChartPreview();
  const { getFeatureColor } = useVisitorFill(worldData);

  if (isLoading || !worldData) {
    return <GlobeLoading />;
  }

  return (
    <GlobeChart
      aspectRatio={ASPECT_RATIO}
      className={CLIP_CLASS}
      clickToZoom
      data={worldData}
      defaultView="flat"
      flatProjection="equalEarth"
      zoomEnabled={!staticPreview}
      zoomMax={8}
    >
      <GlobeSphere />
      <GlobeFeature
        getFeatureColor={getFeatureColor}
        getFeaturePattern={hasNoData}
      />
      {GLOBE_SAMPLE_CITIES.map((city) => (
        <GlobeMarker
          coordinates={city.coordinates}
          id={city.id}
          key={city.id}
          label={city.name}
          size={5}
          value={city.users}
        />
      ))}
      <GlobeTooltip
        getFeatureValue={visitorsOf}
        markerValueLabel="Online now"
        valueLabel="Visitors"
      />
      {staticPreview ? null : <GlobeZoomControls />}
    </GlobeChart>
  );
}

// ---------------------------------------------------------------------------
// (d) Minimal monochrome
// ---------------------------------------------------------------------------

const MONO_LAND =
  "color-mix(in oklab, var(--muted-foreground) 32%, transparent)";

export const globeMinimalCode = `<GlobeChart autoRotate={6} data={geojson} rotate={[28, -28]}>
  <GlobeSphere fill="var(--muted)" fillOpacity={0.35} stroke="var(--border)" />
  <GlobeGraticule step={[15, 15]} />
  <GlobeFeature
    fadedOpacity={1}
    fill="color-mix(in oklab, var(--muted-foreground) 32%, transparent)"
    stroke="none"
  />
  {cities.map((city) => (
    <GlobeMarker
      color="var(--chart-1)"
      coordinates={city.coordinates}
      id={city.id}
      key={city.id}
      label={city.name}
      pulse="always"
      size={5}
      value={city.users}
    />
  ))}
  <GlobeTooltip markerValueLabel="Online now" />
</GlobeChart>`;

/**
 * One land tone on a faint sphere and graticule, so the only colour is the
 * live city markers.
 */
export function GlobeMinimalExample({
  aspectRatio = ASPECT_RATIO,
}: {
  aspectRatio?: string;
}) {
  const { worldData, isLoading } = useWorldDataStandalone();
  const staticPreview = useStaticChartPreview();

  if (isLoading || !worldData) {
    return <GlobeLoading />;
  }

  return (
    <GlobeChart
      aspectRatio={aspectRatio}
      autoRotate={staticPreview ? false : 6}
      className={CLIP_CLASS}
      data={worldData}
      globeSize={staticPreview ? 0.94 : 0.9}
      rotate={ROTATE}
    >
      <GlobeSphere
        fill="var(--muted)"
        fillOpacity={0.35}
        stroke="var(--border)"
      />
      <GlobeGraticule step={[15, 15]} />
      <GlobeFeature fadedOpacity={1} fill={MONO_LAND} stroke="none" />
      {GLOBE_SAMPLE_CITIES.map((city) => (
        <GlobeMarker
          color="var(--chart-1)"
          coordinates={city.coordinates}
          id={city.id}
          key={city.id}
          label={city.name}
          pulse={staticPreview ? "none" : "always"}
          size={5}
          value={city.users}
        />
      ))}
      <GlobeTooltip markerValueLabel="Online now" />
    </GlobeChart>
  );
}

// ---------------------------------------------------------------------------
// (e) Mercator
// ---------------------------------------------------------------------------

export const globeMercatorCode = `// Mercator stretches the poles without bound: drop Antarctica.
const regions = {
  ...geojson,
  features: geojson.features.filter((f) => f.properties?.name !== "Antarctica"),
};

<GlobeChart data={regions} defaultView="flat" flatProjection="mercator">
  <GlobeSphere />
  <GlobeFeature
    getFeatureColor={(feature) => colorFor(visitorsByCountry[feature.properties.name ?? ""] ?? null)}
  />
  <GlobeTooltip getFeatureValue={(feature) => visitorsByCountry[feature.properties.name ?? ""]} valueLabel="Visitors" />
  <GlobeViewToggle />
</GlobeChart>`;

/** The familiar web-map projection, rolling back up into the globe. */
export function GlobeMercatorExample() {
  const { worldData, isLoading } = useWorldDataStandalone();
  const staticPreview = useStaticChartPreview();
  const regions = useMemo(
    () =>
      worldData
        ? {
            ...worldData,
            features: worldData.features.filter(
              (feature) => nameOf(feature) !== "Antarctica"
            ),
          }
        : null,
    [worldData]
  );
  const { getFeatureColor } = useVisitorFill(regions);

  if (isLoading || !regions) {
    return <GlobeLoading />;
  }

  return (
    <GlobeChart
      aspectRatio={ASPECT_RATIO}
      className={CLIP_CLASS}
      data={regions}
      defaultView="flat"
      flatProjection="mercator"
      rotate={ROTATE}
    >
      <GlobeSphere />
      <GlobeFeature getFeatureColor={getFeatureColor} />
      <GlobeTooltip getFeatureValue={visitorsOf} valueLabel="Visitors" />
      {staticPreview ? null : <GlobeViewToggle />}
    </GlobeChart>
  );
}

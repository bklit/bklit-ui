"use client";

import { Icon } from "@bklitui/icons";
import {
  GlobeChart,
  GlobeFeature,
  type GlobeFeatureData,
  GlobeMarker,
  GlobeSphere,
  GlobeTooltip,
  globeFeatureKey,
  useGlobe,
} from "@bklitui/ui/charts";
import { useCallback, useMemo } from "react";
import { Button } from "@/components/ui/button";
import {
  countryVisitors,
  GLOBE_SAMPLE_CITIES,
  visitorScale,
} from "./globe-sample-data";
import { useWorldDataStandalone } from "./use-world-data";

const nameOf = (feature: GlobeFeatureData) =>
  String(feature.properties?.name ?? "");

const CITY_STOPS = ["london", "tokyo"] as const;
const COUNTRY_STOP = "Brazil";

/** Toolbar built only on `useGlobe()` — it must render inside GlobeChart. */
function CustomGlobeControls({
  features,
}: {
  features: readonly GlobeFeatureData[];
}) {
  const {
    view,
    toggleView,
    zoom,
    zoomMin,
    zoomMax,
    zoomIn,
    zoomOut,
    resetZoom,
    focusFeature,
    focusPoint,
    focusedKey,
    isZoomed,
  } = useGlobe();

  const countryIndex = features.findIndex((f) => nameOf(f) === COUNTRY_STOP);
  const country = features[countryIndex];
  const countryKey = country ? globeFeatureKey(country, countryIndex) : null;

  return (
    <>
      <div className="pointer-events-none absolute top-2 right-2 left-2 flex items-center justify-between gap-2 *:pointer-events-auto">
        <Button
          aria-label={
            view === "globe" ? "Unroll to flat map" : "Roll into globe"
          }
          onClick={toggleView}
          size="xs"
          variant="outline"
        >
          {view === "globe" ? "Unroll" : "Roll up"}
        </Button>
        <output
          aria-live="polite"
          className="rounded-md border bg-background/80 px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground tabular-nums backdrop-blur-sm"
        >
          {zoom.toFixed(1)}×
        </output>
      </div>
      <div className="pointer-events-none absolute right-2 bottom-2 left-2 flex flex-wrap items-end justify-between gap-2 *:pointer-events-auto">
        <fieldset
          aria-label="Fly to"
          className="m-0 flex flex-wrap gap-1 border-0 p-0"
        >
          {CITY_STOPS.map((id) => {
            const city = GLOBE_SAMPLE_CITIES.find((c) => c.id === id);
            if (!city) {
              return null;
            }
            return (
              <Button
                aria-pressed={focusedKey === city.id}
                key={city.id}
                onClick={() => focusPoint(city.coordinates, city.id)}
                size="xs"
                variant={focusedKey === city.id ? "secondary" : "outline"}
              >
                {city.name}
              </Button>
            );
          })}
          {countryKey ? (
            <Button
              aria-pressed={focusedKey === countryKey}
              onClick={() => focusFeature(countryIndex)}
              size="xs"
              variant={focusedKey === countryKey ? "secondary" : "outline"}
            >
              {COUNTRY_STOP}
            </Button>
          ) : null}
        </fieldset>
        <fieldset
          aria-label="Zoom"
          className="m-0 ms-auto flex gap-1 border-0 p-0"
        >
          <Button
            aria-label="Reset zoom"
            disabled={!isZoomed}
            onClick={resetZoom}
            size="icon-xs"
            variant="outline"
          >
            <Icon name="IconArrowRotateClockwise" />
          </Button>
          <Button
            aria-label="Zoom out"
            disabled={zoom <= zoomMin + 0.001 && !isZoomed}
            onClick={() => zoomOut()}
            size="icon-xs"
            variant="outline"
          >
            <Icon name="IconMinusSmall" />
          </Button>
          <Button
            aria-label="Zoom in"
            disabled={zoom >= zoomMax - 0.001}
            onClick={() => zoomIn()}
            size="icon-xs"
            variant="outline"
          >
            <Icon name="IconPlusSmall" />
          </Button>
        </fieldset>
      </div>
    </>
  );
}

/** Flat map with a custom toolbar driven by `useGlobe()`. */
export function GlobeHookControlsDemo() {
  const { worldData, isLoading } = useWorldDataStandalone();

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

  if (isLoading || !worldData) {
    return (
      <div className="flex aspect-3/2 w-full items-center justify-center">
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

  return (
    <GlobeChart
      aspectRatio="3 / 2"
      clickToZoom
      data={worldData}
      defaultView="flat"
    >
      <GlobeSphere />
      <GlobeFeature
        getFeatureColor={getFeatureColor}
        getFeaturePattern={getFeaturePattern}
        patternSpacing={1}
      />
      {GLOBE_SAMPLE_CITIES.map((city) => (
        <GlobeMarker
          coordinates={city.coordinates}
          id={city.id}
          key={city.id}
          label={city.name}
          value={city.users}
        />
      ))}
      <GlobeTooltip markerValueLabel="Online now" />
      <CustomGlobeControls features={worldData.features} />
    </GlobeChart>
  );
}

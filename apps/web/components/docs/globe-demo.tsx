"use client";

import {
  GlobeChart,
  GlobeFeature,
  type GlobeFeatureData,
  GlobeMarker,
  GlobeSphere,
  GlobeTooltip,
  GlobeViewToggle,
  GlobeZoomControls,
} from "@bklitui/ui/charts";
import { useCallback, useMemo } from "react";
import {
  countryVisitors,
  GLOBE_SAMPLE_CITIES,
  visitorScale,
} from "./globe-sample-data";
import { useWorldDataStandalone } from "./use-world-data";

const nameOf = (feature: GlobeFeatureData) =>
  String(feature.properties?.name ?? "");

/** Visitors by country on a spinning globe that unrolls into a flat map. */
export function GlobeDemo() {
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
  const getFeatureValue = useCallback(
    (feature: GlobeFeatureData) =>
      countryVisitors(nameOf(feature)) ?? undefined,
    []
  );

  if (isLoading) {
    return (
      <div className="flex aspect-video w-full items-center justify-center">
        <div className="animate-pulse text-muted-foreground text-sm">
          Loading map data...
        </div>
      </div>
    );
  }

  if (!worldData) {
    return (
      <div className="flex aspect-video w-full items-center justify-center">
        <div className="text-destructive text-sm">Failed to load map data</div>
      </div>
    );
  }

  return (
    <GlobeChart autoRotate={4} clickToZoom data={worldData}>
      <GlobeSphere />
      <GlobeFeature
        getFeatureColor={getFeatureColor}
        getFeaturePattern={getFeaturePattern}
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
      <GlobeTooltip
        getFeatureValue={getFeatureValue}
        markerValueLabel="Online now"
        valueLabel="Visitors"
      />
      <GlobeViewToggle />
      <GlobeZoomControls />
    </GlobeChart>
  );
}

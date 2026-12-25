"use client";

import { geoArea, geoCentroid } from "d3-geo";
import type { Geometry } from "geojson";
import { useCallback } from "react";
import { type ChartPointAtRef, useChartPointAt } from "../chart-accessibility";
import type { Region } from "../region-description";
import { moveCursorTooltip } from "../tooltip/cursor-tooltip-box";
import {
  useChoroplethInteraction,
  useChoroplethStable,
} from "./choropleth-context";

/** The middle of the largest landmass, so France isn't in the Atlantic. */
function mainCentre(geometry: Geometry): [number, number] {
  if (geometry.type !== "MultiPolygon") {
    return geoCentroid(geometry);
  }
  let largest: Geometry = geometry;
  let largestArea = 0;
  for (const coordinates of geometry.coordinates) {
    const shape: Geometry = { type: "Polygon", coordinates };
    const area = geoArea(shape);
    if (area > largestArea) {
      largest = shape;
      largestArea = area;
    }
  }
  return geoCentroid(largest);
}

/** Moves the map's hover from its keyboard explorer. */
export function RegionPointer({
  pointAtRef,
  regions,
}: {
  pointAtRef: ChartPointAtRef;
  regions: readonly Region[];
}) {
  const { containerRef, features, projectPoint } = useChoroplethStable();
  const { setHoveredFeatureIndex, setTooltipData } = useChoroplethInteraction();
  const pointAt = useCallback(
    (index: number | null) => {
      const featureIndex =
        index === null ? undefined : regions[index]?.featureIndex;
      const feature =
        featureIndex === undefined ? undefined : features[featureIndex];
      const at = feature && projectPoint(mainCentre(feature.geometry));
      if (featureIndex === undefined || !feature || !at) {
        setHoveredFeatureIndex(null);
        setTooltipData(null);
        return;
      }
      const [x, y] = at;
      moveCursorTooltip(containerRef.current, x, y);
      setHoveredFeatureIndex(featureIndex);
      setTooltipData({ feature, featureIndex, x, y });
    },
    [
      containerRef,
      features,
      projectPoint,
      regions,
      setHoveredFeatureIndex,
      setTooltipData,
    ]
  );
  useChartPointAt(pointAtRef, pointAt);
  return null;
}

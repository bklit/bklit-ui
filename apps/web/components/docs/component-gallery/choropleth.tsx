import { geoGraticule, geoNaturalEarth1, geoPath } from "d3-geo";
import { mesh } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import world from "@/lib/og-data/world-countries.json";
import { repeat, Stroke } from "./pen";

// Use the docs' local topology, omitting the southern ice shelf at this scale.
export function Choropleth() {
  const topology = world as unknown as Topology<
    Record<string, GeometryCollection<{ name: string }>>
  >;
  const countries = Object.values(topology.objects)[0];
  if (!countries) {
    return null;
  }
  const regions = {
    ...countries,
    geometries: countries.geometries.filter(
      ({ properties }) =>
        !(
          properties &&
          "name" in properties &&
          properties.name === "Antarctica"
        )
    ),
  };
  const projection = geoNaturalEarth1().scale(83).translate([280, 239]);
  const path = geoPath(projection).digits(0);
  return (
    <>
      <Stroke
        d={path(geoGraticule().step([30, 30]).precision(10)()) ?? ""}
        tone="guide"
      />
      <Stroke
        d={path(mesh(topology, regions, (a, b) => a !== b)) ?? ""}
        tone="secondary"
      />
      <Stroke d={path(mesh(topology, regions, (a, b) => a === b)) ?? ""} />
      <Stroke
        d={repeat(45, (i) => `M${60 + i * 10} 385v${i % 5 ? 6 : 14}`)}
        tone="secondary"
      />
    </>
  );
}

import {
  geoGraticule,
  geoNaturalEarth1,
  geoOrthographic,
  geoPath,
} from "d3-geo";
import { mesh } from "topojson-client";
import type { GeometryCollection, Topology } from "topojson-specification";
import world from "@/lib/og-data/world-countries.json";
import { box, Dial, dot, repeat, Stroke, steps } from "./pen";

export function Heatmap() {
  return (
    <>
      {steps(11).map((i) =>
        steps(7).map((j) => {
          const x = 62 + i * 40;
          const y = 82 + j * 40;
          const amount = Math.round(
            2 + Math.cos(i * 0.84 + j * 0.5) + Math.sin(i * 0.3 - j * 1.5)
          );
          return (
            <g key={x + y * 1000}>
              <Stroke
                d={box(x, y, 34, 34)}
                tone={amount > 2 ? "primary" : "guide"}
              />
              {amount > 0 && (
                <Stroke
                  d={repeat(amount, (k) =>
                    box(x + 4 * k + 3, y + 4 * k + 3, 28 - 8 * k, 28 - 8 * k)
                  )}
                  tone="secondary"
                />
              )}
            </g>
          );
        })
      )}
      <Stroke
        d={
          repeat(11, (i) => `M${79 + i * 40} 68v-9`) +
          repeat(7, (j) => `M48 ${99 + j * 40}h-9`)
        }
        tone="secondary"
      />
    </>
  );
}

export function Sankey() {
  const paths = [
    [84, 68, 16],
    [148, 268, 9],
    [228, 132, 13],
    [280, 304, 6],
    [328, 184, 9],
  ];
  return (
    <>
      {paths.map(([a = 0, b = 0, weight = 0]) => {
        const strand = (i: number) =>
          `M78 ${a + i * 4}C255 ${a + i * 4} 305 ${b + i * 4} 482 ${b + i * 4}`;
        return (
          <g key={a}>
            <Stroke d={strand(0) + strand(weight)} />
            <Stroke
              d={repeat(weight - 1, (i) => strand(i + 1))}
              tone="secondary"
            />
          </g>
        );
      })}
      <Stroke
        d={
          box(64, 84, 14, 100) +
          box(64, 228, 14, 76) +
          box(64, 328, 14, 36) +
          box(482, 68, 14, 152) +
          box(482, 268, 14, 60)
        }
      />
    </>
  );
}

export function Globe() {
  const projection = geoOrthographic()
    .rotate([-15, -23, 24])
    .scale(158)
    .translate([280, 220]);
  const path = geoPath(projection).digits(1);
  const lines = geoGraticule().step([12, 12]).precision(6)();
  const sites: [number, number][] = [
    [-3, 52],
    [8, 48],
    [31, 30],
    [74, 20],
    [18, -34],
    [-46, -23],
  ];
  return (
    <>
      <Dial />
      <Stroke d={dot(280, 220, 158)} />
      <Stroke d={path(lines) ?? ""} tone="secondary" />
      <Stroke
        d={
          path({
            type: "MultiLineString",
            coordinates: sites.slice(1).map((p) => [[-3, 52], p]),
          }) ?? ""
        }
      />
      {sites.map((site) => {
        const [x, y] = projection(site) ?? [0, 0];
        return <Stroke d={dot(x, y, 6) + dot(x, y, 12)} key={site[0]} />;
      })}
    </>
  );
}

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

import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { geoPath } from "d3-geo";
import {
  buildProjection,
  type GlobeFlatProjection,
  type GlobeFrame,
  type GlobeMorph,
  IDLE_CAMERA,
} from "../globe/globe-projection";

const frame = (overrides: Partial<GlobeFrame> = {}): GlobeFrame => ({
  camera: IDLE_CAMERA,
  mode: "blend",
  flat: "equirectangular",
  progress: 0,
  rotate: [-10, -25],
  pan: 0,
  recentre: true,
  straightenFirst: true,
  width: 800,
  height: 450,
  globeSize: 0.9,
  offset: [0, 0],
  padding: 16,
  ...overrides,
});

// A polygon around the south pole, like Antarctica.
const southCap = {
  type: "Polygon" as const,
  coordinates: [
    [
      [-180, -70],
      [-90, -70],
      [0, -70],
      [90, -70],
      [180, -70],
      [180, -90],
      [-180, -90],
      [-180, -70],
    ],
  ],
};

describe("globe morph projection", () => {
  it("projects finite points for every morph, flat projection and progress", () => {
    const modes: GlobeMorph[] = ["blend", "unroll"];
    const flats: GlobeFlatProjection[] = [
      "equirectangular",
      "naturalEarth",
      "equalEarth",
      "mercator",
    ];
    for (const mode of modes) {
      for (const flat of flats) {
        for (const progress of [0, 0.25, 0.5, 0.75, 1]) {
          const projection = buildProjection(frame({ mode, flat, progress }));
          const point = projection([12, 41]);
          assert.ok(point, `${mode}/${flat}@${progress} hid a facing point`);
          assert.ok(point.every(Number.isFinite));
          const sphere = geoPath(projection)({ type: "Sphere" }) ?? "";
          assert.ok(sphere.length > 0 && !sphere.includes("NaN"));
        }
      }
    }
  });

  it("keeps a pole-covering polygon small on the globe (clip order)", () => {
    // Antimeridian-before-circle clipping inverts it to fill the whole disc.
    for (const lon of [-150, -60, 0, 60, 150]) {
      const projection = buildProjection(
        frame({ rotate: [lon, -20], progress: 0.3 })
      );
      const path = geoPath(projection);
      const cap = path.area(southCap);
      const disc = path.area({ type: "Sphere" });
      assert.ok(cap < disc * 0.5, `south cap filled the globe at λ=${lon}`);
    }
  });

  it("centres a focused camera in the frame", () => {
    const camera = { lon: 139.7, lat: 35.7, zoom: 3, weight: 1 };
    for (const progress of [0, 0.5, 1]) {
      const point = buildProjection(frame({ camera, progress }))([
        camera.lon,
        camera.lat,
      ]);
      assert.ok(point);
      assert.ok(Math.abs(point[0] - 400) < 1 && Math.abs(point[1] - 225) < 1);
    }
  });
});

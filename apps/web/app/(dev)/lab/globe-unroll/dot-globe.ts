/**
 * Dot grid on the sphere — the lab's take on `ChoroplethDotGrid`.
 *
 * Production lays a pixel lattice over the flat map and assigns each dot to
 * the region under its centre. Here the lattice lives in lon/lat instead, so
 * dots ride the globe, foreshorten at the horizon and unroll with the morph.
 * Each dot is assigned to a country once, by looking its lon/lat up in an
 * index-coloured equirectangular canvas (the same hit-canvas trick).
 */
import {
  type GeoPermissibleObjects,
  type GeoProjection,
  geoEquirectangular,
  geoPath,
} from "d3-geo";
import {
  frameClipAngle,
  frameRotation,
  frameScale,
  frameShape,
  type MorphFrame,
} from "./projections";

export type DotLattice = "hex" | "square" | "fibonacci";

export const DOT_LATTICE_LABELS: Record<DotLattice, string> = {
  hex: "Hex",
  square: "Square",
  fibonacci: "Fibonacci",
};

export interface DotField {
  /** Lattice spacing in degrees. */
  gap: number;
  count: number;
  lon: Float64Array;
  lat: Float64Array;
  /** Unit vector per dot, for cheap horizon tests. */
  x: Float64Array;
  y: Float64Array;
  z: Float64Array;
  /** Country index, or -1 for ocean. */
  feature: Int32Array;
  /** Dot indices sorted by country, with each country's run in `groups`. */
  order: Int32Array;
  groups: { feature: number; start: number; end: number }[];
}

const RAD = Math.PI / 180;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

/** Lattice points (degrees) spaced about `gap` degrees apart on the sphere. */
function latticePoints(gap: number, lattice: DotLattice): [number, number][] {
  const points: [number, number][] = [];
  if (lattice === "fibonacci") {
    // Spiral with the same density as a hex lattice of this gap.
    const cell = (gap * RAD) ** 2 * 0.866;
    const n = Math.round((4 * Math.PI) / cell);
    for (let i = 0; i < n; i++) {
      const y = 1 - ((i + 0.5) / n) * 2;
      const lon = ((((i * GOLDEN_ANGLE) / RAD) % 360) + 360) % 360;
      points.push([lon - 180, Math.asin(y) / RAD]);
    }
    return points;
  }
  const rowStep = lattice === "hex" ? gap * 0.866 : gap;
  let row = 0;
  for (let lat = -90 + rowStep / 2; lat < 90; lat += rowStep, row++) {
    // Whole number of dots per row so the antimeridian seam stays even.
    const perRow = Math.max(1, Math.round((360 * Math.cos(lat * RAD)) / gap));
    const step = 360 / perRow;
    const offset = lattice === "hex" && row % 2 === 1 ? step / 2 : 0;
    for (let i = 0; i < perRow; i++) {
      points.push([-180 + offset + i * step, lat]);
    }
  }
  return points;
}

/** Equirectangular hit canvas: country index + 1 encoded as RGB; 0 = ocean. */
function hitCanvas(features: readonly GeoPermissibleObjects[], width: number) {
  const height = width / 2;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    return null;
  }
  // No anti-aliasing seams between ids: fill each region in its own colour.
  ctx.imageSmoothingEnabled = false;
  const projection = geoEquirectangular()
    .scale(width / (2 * Math.PI))
    .translate([width / 2, height / 2]);
  const path = geoPath(projection, ctx);
  features.forEach((feature, index) => {
    const id = index + 1;
    ctx.beginPath();
    path(feature);
    ctx.fillStyle = `rgb(${id % 256},${Math.floor(id / 256) % 256},${Math.floor(id / 65_536)})`;
    ctx.fill();
  });
  const pixels = ctx.getImageData(0, 0, width, height).data;
  return { pixels, width, height };
}

// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: one pass building typed arrays
export function buildDotField(
  features: readonly GeoPermissibleObjects[],
  gap: number,
  lattice: DotLattice
): DotField | null {
  if (typeof document === "undefined" || features.length === 0) {
    return null;
  }
  const hit = hitCanvas(features, 2048);
  if (!hit) {
    return null;
  }
  const points = latticePoints(Math.max(0.4, gap), lattice);
  const count = points.length;
  const field: DotField = {
    gap: Math.max(0.4, gap),
    count,
    lon: new Float64Array(count),
    lat: new Float64Array(count),
    x: new Float64Array(count),
    y: new Float64Array(count),
    z: new Float64Array(count),
    feature: new Int32Array(count),
    order: new Int32Array(count),
    groups: [],
  };
  for (let i = 0; i < count; i++) {
    const [lon, lat] = points[i] ?? [0, 0];
    field.lon[i] = lon;
    field.lat[i] = lat;
    const cl = Math.cos(lat * RAD);
    field.x[i] = cl * Math.cos(lon * RAD);
    field.y[i] = cl * Math.sin(lon * RAD);
    field.z[i] = Math.sin(lat * RAD);
    const px = Math.min(
      hit.width - 1,
      Math.max(0, Math.floor(((lon + 180) / 360) * hit.width))
    );
    const py = Math.min(
      hit.height - 1,
      Math.max(0, Math.floor(((90 - lat) / 180) * hit.height))
    );
    const p = (py * hit.width + px) * 4;
    const alpha = hit.pixels[p + 3] ?? 0;
    const id =
      alpha === 0
        ? 0
        : (hit.pixels[p] ?? 0) +
          (hit.pixels[p + 1] ?? 0) * 256 +
          (hit.pixels[p + 2] ?? 0) * 65_536;
    field.feature[i] = id > 0 && id <= features.length ? id - 1 : -1;
  }
  const sorted = Array.from({ length: count }, (_, i) => i).sort(
    (a, b) => (field.feature[a] ?? -1) - (field.feature[b] ?? -1)
  );
  field.order.set(sorted);
  let start = 0;
  for (let k = 1; k <= count; k++) {
    const prev = field.feature[sorted[k - 1] ?? 0] ?? -1;
    const next = k < count ? (field.feature[sorted[k] ?? 0] ?? -1) : null;
    if (next !== prev) {
      field.groups.push({ feature: prev, start, end: k });
      start = k;
    }
  }
  return field;
}

/** Unit vector for a [lon, lat] in degrees. */
export function unitVector(lon: number, lat: number): [number, number, number] {
  const cl = Math.cos(lat * RAD);
  return [
    cl * Math.cos(lon * RAD),
    cl * Math.sin(lon * RAD),
    Math.sin(lat * RAD),
  ];
}

export interface DotFieldOptions {
  dotSize: number;
  zoomDotSize: number;
  maxZoom: number;
  ocean: boolean;
  oceanScale: number;
  foreshorten: boolean;
}

export interface DotFieldStyle {
  /** Resolved (canvas-ready) colour per country index. */
  colorFor: (feature: number) => string;
  alphaFor: (feature: number) => number;
  oceanColor: string;
  oceanAlpha: number;
}

/** Degrees over which dots shrink away as they reach the horizon. */
const HORIZON_SHRINK_DEG = 6;

/**
 * Draw every visible dot for this frame onto a 2D canvas (already scaled for
 * device pixels). One path + fill per country, so it can be coloured and
 * dimmed as a unit; an SVG path per dot is far too heavy at ~10k dots.
 */
// biome-ignore lint/complexity/noExcessiveCognitiveComplexity: tight per-dot loop, kept inline
export function drawDotField(
  ctx: CanvasRenderingContext2D,
  field: DotField,
  projection: GeoProjection,
  frame: MorphFrame,
  options: DotFieldOptions,
  style: DotFieldStyle
): void {
  const cap = frameClipAngle(frame);
  const cosCap = cap === null ? -2 : Math.cos(cap * RAD);
  // Only dots within HORIZON_SHRINK_DEG of the cap edge need the acos.
  const cosShrinkStart =
    cap === null ? -2 : Math.cos((cap - HORIZON_SHRINK_DEG) * RAD);
  const [rl, rp] = frameRotation(frame);
  const [cx, cy, cz] = unitVector(-rl, -rp);
  const shape = frameShape(frame);
  const centre = projection([-rl, -rp]) ?? [frame.width / 2, frame.height / 2];

  const zoomProgress = Math.min(
    1,
    Math.max(0, (frame.camera.zoom - 1) / Math.max(0.01, options.maxZoom - 1))
  );
  const size =
    options.dotSize + (options.zoomDotSize - options.dotSize) * zoomProgress;
  const radius = (field.gap * RAD * frameScale(frame) * size) / 2;
  const margin = radius * 2;
  const foreshorten = options.foreshorten && shape < 1;

  for (const group of field.groups) {
    const ocean = group.feature < 0;
    if (ocean && !options.ocean) {
      continue;
    }
    const alpha = ocean ? style.oceanAlpha : style.alphaFor(group.feature);
    if (alpha <= 0) {
      continue;
    }
    const scale = ocean ? options.oceanScale : 1;
    ctx.beginPath();
    let drawn = 0;
    for (let k = group.start; k < group.end; k++) {
      const i = field.order[k] ?? 0;
      const cosd =
        (field.x[i] ?? 0) * cx +
        (field.y[i] ?? 0) * cy +
        (field.z[i] ?? 0) * cz;
      if (cosd < cosCap) {
        continue;
      }
      let shrink = 1;
      if (cap !== null && cosd < cosShrinkStart) {
        const distance = Math.acos(Math.max(-1, Math.min(1, cosd))) / RAD;
        shrink = Math.min(1, (cap - distance) / HORIZON_SHRINK_DEG);
      }
      const r = radius * shrink * scale;
      if (r < 0.2) {
        continue;
      }
      const point = projection([field.lon[i] ?? 0, field.lat[i] ?? 0]);
      if (!point) {
        continue;
      }
      const [x, y] = point;
      if (
        x < -margin ||
        y < -margin ||
        x > frame.width + margin ||
        y > frame.height + margin
      ) {
        continue;
      }
      ctx.moveTo(x + r, y);
      if (foreshorten) {
        const dx = x - centre[0];
        const dy = y - centre[1];
        // Short axis along the radius, like a disc on the sphere seen edge-on.
        const squash = Math.max(0.15, cosd) * (1 - shape) + shape;
        if (squash < 0.98 && dx * dx + dy * dy > 0.25) {
          const angle = Math.atan2(dy, dx);
          ctx.moveTo(
            x + Math.cos(angle) * r * squash,
            y + Math.sin(angle) * r * squash
          );
          ctx.ellipse(x, y, r * squash, r, angle, 0, Math.PI * 2);
          drawn++;
          continue;
        }
      }
      ctx.arc(x, y, r, 0, Math.PI * 2);
      drawn++;
    }
    if (drawn > 0) {
      ctx.globalAlpha = alpha;
      ctx.fillStyle = ocean ? style.oceanColor : style.colorFor(group.feature);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
}

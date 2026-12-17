/**
 * Globe ↔ flat map morph math.
 *
 * Every frame builds a d3 projection from a custom raw projection that sits
 * between the orthographic globe (`progress` 0) and a flat target
 * (`progress` 1). The raw outputs pixels, so the projection runs at scale 1
 * and both ends can be fitted to the frame independently.
 */
import {
  type GeoProjection,
  type GeoRawProjection,
  type GeoStream,
  geoClipAntimeridian,
  geoClipCircle,
  geoDistance,
  geoEqualEarthRaw,
  geoEquirectangularRaw,
  geoMercatorRaw,
  geoNaturalEarth1Raw,
  geoOrthographicRaw,
  geoProjection,
} from "d3-geo";

export type FlatId =
  | "equirectangular"
  | "naturalEarth"
  | "equalEarth"
  | "mercator";

/**
 * - `blend`: lerp the globe's raw output toward the flat map's (Bostock's
 *   projection transition) while the clip circle grows from 90° to 180°.
 * - `unroll`: flatten the sphere's curvature (k: 1 → 0), so the globe's
 *   radius grows to infinity and its surface lays out flat, then settle into
 *   the target projection.
 */
export type MorphMode = "blend" | "unroll";

export const FLAT_LABELS: Record<FlatId, string> = {
  equirectangular: "Equirectangular",
  naturalEarth: "Natural Earth",
  equalEarth: "Equal Earth",
  mercator: "Mercator",
};

export const MODE_LABELS: Record<MorphMode, string> = {
  blend: "Blend",
  unroll: "Unroll",
};

export const MODE_NOTES: Record<MorphMode, string> = {
  blend:
    "Lerps each projected point from globe to map while the visible cap widens from a hemisphere to the whole sphere.",
  unroll:
    "Flattens the sphere's curvature — the globe swells and its surface lays flat like peeling a ball — then eases into the target projection.",
};

const MERCATOR_MAX_LAT = (85 * Math.PI) / 180;

const FLAT_RAW: Record<FlatId, GeoRawProjection> = {
  equirectangular: geoEquirectangularRaw,
  naturalEarth: geoNaturalEarth1Raw,
  equalEarth: geoEqualEarthRaw,
  // Clamp so the poles (sphere outline, graticule) stay finite.
  mercator: (lambda, phi) =>
    geoMercatorRaw(
      lambda,
      Math.max(-MERCATOR_MAX_LAT, Math.min(MERCATOR_MAX_LAT, phi))
    ),
};

/** Half-width / half-height of a raw projection over the whole sphere. */
function rawHalfExtent(raw: GeoRawProjection): [number, number] {
  let x = 0;
  let y = 0;
  for (let i = 0; i <= 72; i++) {
    const lambda = -Math.PI + (i / 72) * 2 * Math.PI;
    for (let j = 0; j <= 36; j++) {
      const phi = -Math.PI / 2 + (j / 36) * Math.PI;
      const [px, py] = raw(lambda, phi);
      x = Math.max(x, Math.abs(px));
      y = Math.max(y, Math.abs(py));
    }
  }
  return [x, y];
}

const HALF_EXTENT = Object.fromEntries(
  (Object.keys(FLAT_RAW) as FlatId[]).map((id) => [
    id,
    rawHalfExtent(FLAT_RAW[id]),
  ])
) as Record<FlatId, [number, number]>;

/** Scale that fits a flat projection inside `width × height` (with padding). */
export function flatFitScale(
  flat: FlatId,
  width: number,
  height: number,
  padding: number
): number {
  const [hx, hy] = HALF_EXTENT[flat];
  return Math.min(
    (width - padding * 2) / (2 * hx),
    (height - padding * 2) / (2 * hy)
  );
}

/** Sphere of curvature k (1 = unit sphere, → 0 = plane), seen head-on. */
function curvedRaw(k: number): GeoRawProjection {
  if (k < 1e-4) {
    return (lambda, phi) => [lambda, phi];
  }
  return (lambda, phi) => [
    (Math.sin(k * lambda) * Math.cos(k * phi)) / k,
    Math.sin(k * phi) / k,
  ];
}

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));

/**
 * Click-to-zoom camera. `weight` blends from the free view (0) to looking at
 * `[lon, lat]` (1); `zoom` multiplies the projection scale.
 */
export interface Camera {
  lon: number;
  lat: number;
  zoom: number;
  weight: number;
}

export const IDLE_CAMERA: Camera = { lon: 0, lat: 0, zoom: 1, weight: 0 };

export interface MorphFrame {
  camera: Camera;
  mode: MorphMode;
  flat: FlatId;
  /** 0 = globe, 1 = flat map. */
  progress: number;
  /** Globe rotation [λ, φ] in degrees (drag / spin). */
  rotate: [number, number];
  /** Longitude pan (degrees) applied on the flat side — map drag. */
  pan: number;
  /** Slide the centre longitude to 0° as the map flattens. */
  recentre: boolean;
  /**
   * Straighten the tilt (and recentre) in the first part of the morph, then
   * flatten. Otherwise both run together.
   */
  straightenFirst: boolean;
  width: number;
  height: number;
  /** Globe radius as a fraction of the frame's short side / 2. */
  globeSize: number;
  padding: number;
}

/** Signed shortest angular distance from a to b in degrees. */
export function angleDelta(a: number, b: number): number {
  return ((((b - a) % 360) + 540) % 360) - 180;
}

/** Split progress into (rotation, shape) phases. */
function phases(progress: number, straightenFirst: boolean) {
  if (!straightenFirst) {
    return { turn: progress, shape: progress };
  }
  return {
    turn: clamp01(progress / 0.45),
    shape: clamp01((progress - 0.3) / 0.7),
  };
}

/** The view rotation actually applied at this frame. */
export function frameRotation(frame: MorphFrame): [number, number, number] {
  const { turn } = phases(frame.progress, frame.straightenFirst);
  const { camera } = frame;
  // Globe side: the camera rotates the focus to face the viewer.
  const lambda =
    frame.rotate[0] + angleDelta(frame.rotate[0], -camera.lon) * camera.weight;
  const phi = lerp(frame.rotate[1], -camera.lat, camera.weight);
  // Flat side: centre longitude is 0° / the free view / the focus.
  const freeLambda = (frame.recentre ? 0 : frame.rotate[0]) + frame.pan;
  const flatLambda =
    freeLambda + angleDelta(freeLambda, -camera.lon) * camera.weight;
  return [lambda + angleDelta(lambda, flatLambda) * turn, phi * (1 - turn), 0];
}

/** Pixel scale at this frame — used to convert drag pixels to degrees. */
export function frameScale(frame: MorphFrame): number {
  const { shape } = phases(frame.progress, frame.straightenFirst);
  const globe = (Math.min(frame.width, frame.height) / 2) * frame.globeSize;
  return (
    lerp(
      globe,
      flatFitScale(frame.flat, frame.width, frame.height, frame.padding),
      shape
    ) * frame.camera.zoom
  );
}

/** How flat the frame is (0 = globe, 1 = flat), after phasing. */
export function frameShape(frame: MorphFrame): number {
  return phases(frame.progress, frame.straightenFirst).shape;
}

/** Visible cap at this frame (degrees from the view centre); null = all. */
export function frameClipAngle(frame: MorphFrame): number | null {
  const { shape } = phases(frame.progress, frame.straightenFirst);
  return clipAngleFor(frame.mode, shape);
}

/** Visible cap (degrees from centre); null = whole sphere. */
function clipAngleFor(mode: MorphMode, shape: number): number | null {
  if (mode === "blend") {
    const angle = 90 + 90 * shape;
    return angle >= 179.5 ? null : angle;
  }
  const k = 1 - shape;
  if (k <= 0.5) {
    return null;
  }
  return Math.min(179.5, 90 / k);
}

/**
 * Visible-cap circle, then the antimeridian cut, so countries that straddle
 * the back seam split instead of streaking across the half-flat map. The
 * order matters: antimeridian-first inverts pole-containing polygons
 * (Antarctica fills the whole disc).
 */
function preclipFor(angle: number | null) {
  if (angle === null) {
    return geoClipAntimeridian;
  }
  const circle = geoClipCircle((angle * Math.PI) / 180);
  return (stream: GeoStream) => circle(geoClipAntimeridian(stream));
}

export function buildProjection(frame: MorphFrame): GeoProjection {
  const { shape, turn } = phases(frame.progress, frame.straightenFirst);
  const globeScale =
    (Math.min(frame.width, frame.height) / 2) * frame.globeSize;
  const flatScale = flatFitScale(
    frame.flat,
    frame.width,
    frame.height,
    frame.padding
  );
  const flatRaw = FLAT_RAW[frame.flat];

  let raw: GeoRawProjection;
  if (frame.mode === "blend") {
    raw = (lambda, phi) => {
      const [gx, gy] = geoOrthographicRaw(lambda, phi);
      const [fx, fy] = flatRaw(lambda, phi);
      return [
        lerp(gx * globeScale, fx * flatScale, shape),
        lerp(gy * globeScale, fy * flatScale, shape),
      ];
    };
  } else {
    const curved = curvedRaw(1 - shape);
    // The curved family ends at equirectangular; fit that end on its own.
    const curvedScale = lerp(
      globeScale,
      flatFitScale("equirectangular", frame.width, frame.height, frame.padding),
      shape
    );
    // Hand over to the target late so the unroll reads first.
    const settle = shape * shape * shape;
    raw = (lambda, phi) => {
      const [cx, cy] = curved(lambda, phi);
      const [fx, fy] = flatRaw(lambda, phi);
      return [
        lerp(cx * curvedScale, fx * flatScale, settle),
        lerp(cy * curvedScale, fy * flatScale, settle),
      ];
    };
  }

  const cx = frame.width / 2;
  const cy = frame.height / 2;
  const projection = geoProjection(raw)
    .scale(frame.camera.zoom)
    .translate([cx, cy])
    .rotate(frameRotation(frame))
    .preclip(preclipFor(clipAngleFor(frame.mode, shape)))
    .precision(0.4);

  // Rotation centres the focus on the globe; once the tilt is straightened
  // only its longitude is, so slide the frame to bring its latitude in too.
  // A full shift is exact whenever the focus faces the viewer; behind the
  // horizon its projection folds back, so fade in as it comes round (or
  // once the tilt is straightened away on the flat side).
  const [rl, rp] = frameRotation(frame);
  const facing = Math.cos(
    geoDistance([frame.camera.lon, frame.camera.lat], [-rl, -rp])
  );
  const front = Math.max(0, Math.min(1, facing / 0.3));
  const shift = frame.camera.weight * Math.max(turn, front);
  if (shift > 0) {
    const focus = projection([frame.camera.lon, frame.camera.lat]);
    if (focus) {
      projection.translate([
        cx + (cx - focus[0]) * shift,
        cy + (cy - focus[1]) * shift,
      ]);
    }
  }
  return projection;
}

export type EasingId =
  | "linear"
  | "inOutCubic"
  | "outCubic"
  | "inOutSine"
  | "inOutExpo";

export const EASING_LABELS: Record<EasingId, string> = {
  linear: "Linear",
  inOutCubic: "In-out cubic",
  outCubic: "Out cubic",
  inOutSine: "In-out sine",
  inOutExpo: "In-out expo",
};

export const EASINGS: Record<EasingId, (t: number) => number> = {
  linear: (t) => t,
  inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
  outCubic: (t) => 1 - (1 - t) ** 3,
  inOutSine: (t) => -(Math.cos(Math.PI * t) - 1) / 2,
  inOutExpo: (t) => {
    if (t <= 0) {
      return 0;
    }
    if (t >= 1) {
      return 1;
    }
    return t < 0.5 ? 2 ** (20 * t - 10) / 2 : (2 - 2 ** (-20 * t + 10)) / 2;
  },
};

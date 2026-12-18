/**
 * Camera for the exported card: the frame (background + padding) stays flat
 * and the card is tilted and/or zoomed inside it.
 *
 * A pose is three rotations, a zoom and a zoom focus. Presets are named
 * poses; `custom` reads the pose from its own URL params. Every pose
 * compiles to the same transform function list, so switching between any
 * two interpolates per function (a CSS transition) instead of falling back
 * to a matrix blend.
 */

export const SNAP_VIEW_PRESETS = [
  "flat",
  "left",
  "right",
  "iso",
  "zoom",
] as const;
export type SnapViewPreset = (typeof SNAP_VIEW_PRESETS)[number];
export const SNAP_VIEWS = [...SNAP_VIEW_PRESETS, "custom"] as const;
export type SnapView = (typeof SNAP_VIEWS)[number];

export interface SnapPose {
  /** Degrees. Applied to the card as rotateZ, then rotateY, then rotateX. */
  rx: number;
  ry: number;
  /** Roll (rotateZ), degrees. */
  rz: number;
  /** 1 = whole card; 3 = a third of it fills the card box. */
  zoom: number;
  /** Zoom focus in card fractions (0 = left / top, 1 = right / bottom). */
  fx: number;
  fy: number;
}

export const SNAP_FLAT_POSE: SnapPose = {
  rx: 0,
  ry: 0,
  rz: 0,
  zoom: 1,
  fx: 0.5,
  fy: 0.5,
};

export const SNAP_VIEW_POSES: Record<
  SnapViewPreset,
  SnapPose & { label: string; short: string }
> = {
  flat: { label: "Flat", short: "Flat", ...SNAP_FLAT_POSE },
  left: {
    label: "Tilt left",
    short: "Left",
    ...SNAP_FLAT_POSE,
    rx: 10,
    ry: -22,
    rz: 2,
  },
  right: {
    label: "Tilt right",
    short: "Right",
    ...SNAP_FLAT_POSE,
    rx: 10,
    ry: 22,
    rz: -2,
  },
  iso: {
    label: "Isometric",
    short: "Iso",
    ...SNAP_FLAT_POSE,
    rx: 48,
    ry: 0,
    rz: -28,
  },
  // Close-up on the latest data: the bottom-right corner stays put.
  zoom: {
    label: "Zoom",
    short: "Zoom",
    ...SNAP_FLAT_POSE,
    zoom: 1.7,
    fx: 1,
    fy: 1,
  },
};

/** Slider ranges (and the URL clamp). */
export const SNAP_POSE_LIMITS = {
  rx: { min: -60, max: 60, step: 1 },
  ry: { min: -60, max: 60, step: 1 },
  rz: { min: -45, max: 45, step: 1 },
  zoom: { min: 1, max: 3, step: 0.05 },
  fx: { min: 0, max: 1, step: 0.01 },
  fy: { min: 0, max: 1, step: 0.01 },
} as const satisfies Record<
  keyof SnapPose,
  { min: number; max: number; step: number }
>;

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

/** Clamps to the slider ranges and rounds to their steps (short URLs). */
export function normalizeSnapPose(pose: SnapPose): SnapPose {
  const out = { ...pose };
  for (const key of Object.keys(SNAP_POSE_LIMITS) as (keyof SnapPose)[]) {
    const { min, max, step } = SNAP_POSE_LIMITS[key];
    const value = Number.isFinite(pose[key]) ? pose[key] : SNAP_FLAT_POSE[key];
    const stepped = Math.round(clamp(value, min, max) / step) * step;
    // Strip float noise (0.15000000000000002).
    out[key] = Math.round(stepped * 1000) / 1000;
  }
  return out;
}

/** The pose a view shows: a preset's own, or the custom params. */
export function resolveSnapPose(view: SnapView, custom: SnapPose): SnapPose {
  return view === "custom" ? normalizeSnapPose(custom) : SNAP_VIEW_POSES[view];
}

/** Camera distance as a multiple of the card's long edge. */
const PERSPECTIVE_EDGES = 2.4;
/** Breathing room so a tilted card's nearest corner never kisses the frame. */
const FIT_MARGIN = 0.94;

const RAD = Math.PI / 180;

/** Card-local point (origin at its centre) after the pose, projected to 2D. */
function project(
  x: number,
  y: number,
  pose: SnapPose,
  perspective: number
): [number, number] {
  const z1 = Math.cos(pose.rz * RAD);
  const z2 = Math.sin(pose.rz * RAD);
  const y1 = Math.cos(pose.ry * RAD);
  const y2 = Math.sin(pose.ry * RAD);
  const x1 = Math.cos(pose.rx * RAD);
  const x2 = Math.sin(pose.rx * RAD);
  // rotateZ
  const ax = x * z1 - y * z2;
  const ay = x * z2 + y * z1;
  // rotateY (CSS: +angle pushes the right edge away from the viewer)
  const bx = ax * y1;
  const bz = -ax * y2;
  // rotateX (CSS: +angle pushes the top edge away from the viewer)
  const cy = ay * x1 - bz * x2;
  const cz = ay * x2 + bz * x1;
  const w = perspective / (perspective - cz);
  return [bx * w, cy * w];
}

function isTilted(pose: SnapPose) {
  return pose.rx !== 0 || pose.ry !== 0 || pose.rz !== 0;
}

/** True when the pose leaves the card untouched. */
export function isFlatPose(pose: SnapPose) {
  return !isTilted(pose) && pose.zoom <= 1;
}

/**
 * The visible window after zoom, in card fractions (flat approximation for
 * tilted poses): `1 / zoom` of the card, centred on the focus and pushed
 * back inside so the zoom never reveals past the card's edges.
 */
export function snapZoomWindow(pose: SnapPose) {
  const size = 1 / Math.max(1, pose.zoom);
  const half = size / 2;
  const cx = clamp(pose.fx, half, 1 - half);
  const cy = clamp(pose.fy, half, 1 - half);
  return { x: cx - half, y: cy - half, width: size, height: size };
}

/**
 * The card's CSS transform for a pose. A tilt is sized so its projected
 * outline is centred and fits inside the card's own flat box (it never
 * spills into the frame's padding); zoom then scales that toward the focus,
 * clamped so the card box stays covered. `none` for flat, so the default
 * export is untouched.
 */
export function snapPoseTransform(
  pose: SnapPose,
  width: number,
  height: number
): string {
  if (isFlatPose(pose) || width <= 0 || height <= 0) {
    return "none";
  }
  const perspective = Math.round(Math.max(width, height) * PERSPECTIVE_EDGES);
  let fit = 1;
  let tx = 0;
  let ty = 0;
  if (isTilted(pose)) {
    const corners = [
      project(-width / 2, -height / 2, pose, perspective),
      project(width / 2, -height / 2, pose, perspective),
      project(width / 2, height / 2, pose, perspective),
      project(-width / 2, height / 2, pose, perspective),
    ];
    const xs = corners.map(([x]) => x);
    const ys = corners.map(([, y]) => y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    fit = Math.min(width / (maxX - minX), height / (maxY - minY)) * FIT_MARGIN;
    tx = (-(minX + maxX) / 2) * fit;
    ty = (-(minY + maxY) / 2) * fit;
  }

  const zoom = Math.max(1, pose.zoom);
  if (zoom > 1) {
    // Where the focus lands after the tilt (screen px from the box centre),
    // then the window centre: kept far enough in that the zoomed window
    // stays inside the card box.
    const [px, py] = project(
      (pose.fx - 0.5) * width,
      (pose.fy - 0.5) * height,
      pose,
      perspective
    );
    const reachX = (width / 2) * (1 - 1 / zoom);
    const reachY = (height / 2) * (1 - 1 / zoom);
    const cx = clamp(px * fit + tx, -reachX, reachX);
    const cy = clamp(py * fit + ty, -reachY, reachY);
    // x → zoom · x − zoom · c: the window centre lands on the box centre.
    tx = zoom * (tx - cx);
    ty = zoom * (ty - cy);
  }

  const r = (n: number) => Math.round(n * 1000) / 1000;
  return [
    `translate(${r(tx)}px, ${r(ty)}px)`,
    `scale(${r(fit * zoom)})`,
    `perspective(${perspective}px)`,
    `rotateX(${pose.rx}deg)`,
    `rotateY(${pose.ry}deg)`,
    `rotateZ(${pose.rz}deg)`,
  ].join(" ");
}

/** Marks the transformed card so exports can wait for its transition. */
export const SNAP_VIEW_ATTR = "data-snap-view";

/**
 * Resolves once the card's view transition (if any) has finished, so an
 * export straight after switching presets captures the final pose.
 */
export async function settleSnapView(root: HTMLElement): Promise<void> {
  const card = root.querySelector<HTMLElement>(`[${SNAP_VIEW_ATTR}]`);
  if (!card) {
    return;
  }
  await Promise.allSettled(
    card.getAnimations().map((animation) => animation.finished)
  );
}

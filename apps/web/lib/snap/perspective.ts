/**
 * Camera presets for the exported card: the frame (background + padding)
 * stays flat and the card is tilted or zoomed inside it.
 *
 * Every preset compiles to the same transform function list, so switching
 * between any two interpolates per function (a CSS transition) instead of
 * falling back to a matrix blend.
 */

export const SNAP_VIEWS = ["flat", "left", "right", "iso", "zoom"] as const;
export type SnapView = (typeof SNAP_VIEWS)[number];

interface SnapViewPose {
  label: string;
  /** Degrees. Applied to the card as rotateZ, then rotateY, then rotateX. */
  rotateX: number;
  rotateY: number;
  rotateZ: number;
  /** Close-up: scale the card up, anchored to its bottom-right (latest data). */
  zoom?: number;
}

export const SNAP_VIEW_POSES: Record<SnapView, SnapViewPose> = {
  flat: { label: "Flat", rotateX: 0, rotateY: 0, rotateZ: 0 },
  left: { label: "Tilt left", rotateX: 10, rotateY: -22, rotateZ: 2 },
  right: { label: "Tilt right", rotateX: 10, rotateY: 22, rotateZ: -2 },
  iso: { label: "Isometric", rotateX: 48, rotateY: 0, rotateZ: -28 },
  zoom: { label: "Zoom", rotateX: 0, rotateY: 0, rotateZ: 0, zoom: 1.7 },
};

/** Camera distance as a multiple of the card's long edge. */
const PERSPECTIVE_EDGES = 2.4;
/** Breathing room so a tilted card's nearest corner never kisses the frame. */
const FIT_MARGIN = 0.94;

const RAD = Math.PI / 180;

/** Card-local point (origin at its centre) after the pose, projected to 2D. */
function project(
  x: number,
  y: number,
  pose: SnapViewPose,
  perspective: number
): [number, number] {
  const z1 = Math.cos(pose.rotateZ * RAD);
  const z2 = Math.sin(pose.rotateZ * RAD);
  const y1 = Math.cos(pose.rotateY * RAD);
  const y2 = Math.sin(pose.rotateY * RAD);
  const x1 = Math.cos(pose.rotateX * RAD);
  const x2 = Math.sin(pose.rotateX * RAD);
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

/**
 * The card's CSS transform for a preset, sized so its projected outline is
 * centred and fits inside the card's own flat box (so it never spills into
 * the frame's padding). `none` for flat, so the default export is untouched.
 */
export function snapViewTransform(
  view: SnapView,
  width: number,
  height: number
): string {
  if (view === "flat" || width <= 0 || height <= 0) {
    return "none";
  }
  const pose = SNAP_VIEW_POSES[view];
  const perspective = Math.round(Math.max(width, height) * PERSPECTIVE_EDGES);
  let tx = 0;
  let ty = 0;
  let scale = 1;
  if (pose.zoom) {
    // Keep the bottom-right corner where it was: the crop shows the latest
    // part of the chart and the frame clips the rest.
    scale = pose.zoom;
    tx = (-(scale - 1) * width) / 2;
    ty = (-(scale - 1) * height) / 2;
  } else {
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
    scale =
      Math.min(width / (maxX - minX), height / (maxY - minY)) * FIT_MARGIN;
    tx = (-(minX + maxX) / 2) * scale;
    ty = (-(minY + maxY) / 2) * scale;
  }
  const r = (n: number) => Math.round(n * 1000) / 1000;
  return [
    `translate(${r(tx)}px, ${r(ty)}px)`,
    `scale(${r(scale)})`,
    `perspective(${perspective}px)`,
    `rotateX(${pose.rotateX}deg)`,
    `rotateY(${pose.rotateY}deg)`,
    `rotateZ(${pose.rotateZ}deg)`,
  ].join(" ");
}

/** Marks the transformed card so exports can wait for its transition. */
export const SNAP_VIEW_ATTR = "data-snap-view";

/**
 * Resolves once the card's preset transition (if any) has finished, so an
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

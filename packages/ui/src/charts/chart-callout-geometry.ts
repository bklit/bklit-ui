/** Pure leader / label layout for `ChartCallout`. */

export type ChartCalloutDirection =
  | "up-left"
  | "up-right"
  | "down-left"
  | "down-right"
  | "up"
  | "down"
  | "left"
  | "right";

const DIRECTIONS: Record<ChartCalloutDirection, { dx: number; dy: number }> = {
  "up-left": { dx: -1, dy: -1 },
  "up-right": { dx: 1, dy: -1 },
  "down-left": { dx: -1, dy: 1 },
  "down-right": { dx: 1, dy: 1 },
  up: { dx: 0, dy: -1 },
  down: { dx: 0, dy: 1 },
  left: { dx: -1, dy: 0 },
  right: { dx: 1, dy: 0 },
};

/** Diagonal leaders run at 45°: each axis moves length / √2. */
const DIAGONAL = Math.SQRT1_2;
const LABEL_GAP = 5;
export interface ChartCalloutGeometry {
  /** Leader polyline points. */
  points: string;
  labelX: number;
  labelY: number;
  textAnchor: "start" | "middle" | "end";
  dominantBaseline: "central" | "auto" | "hanging";
}

/**
 * Leader and label placement for a point at (`px`, `py`). Mirrors the
 * direction horizontally when `flip` is on and the label (estimated from its
 * length) would run past the plot edge.
 */
export function chartCalloutGeometry(
  px: number,
  py: number,
  options: {
    direction: ChartCalloutDirection;
    flip: boolean;
    length: number;
    shelf: number;
    markerGap: number;
    labelWidth: number;
    innerWidth: number;
  }
): ChartCalloutGeometry {
  const { direction, flip, length, shelf, markerGap, labelWidth, innerWidth } =
    options;
  let { dx } = DIRECTIONS[direction];
  const { dy } = DIRECTIONS[direction];
  const diagonal = dx !== 0 && dy !== 0;
  const run = diagonal ? length * DIAGONAL : length;
  const start = diagonal ? markerGap * DIAGONAL : markerGap;

  if (flip && dx !== 0) {
    const reach = start + run + shelf + LABEL_GAP + labelWidth;
    const overLeft = px - reach < 0;
    const overRight = px + reach > innerWidth;
    if (dx < 0 && overLeft && !overRight) {
      dx = 1;
    } else if (dx > 0 && overRight && !overLeft) {
      dx = -1;
    }
  }

  const sx = px + dx * start;
  const sy = py + dy * start;
  const ex = sx + dx * run;
  const ey = sy + dy * run;
  const lx = ex + dx * shelf;

  if (dx === 0) {
    return {
      points: `${sx},${sy} ${ex},${ey}`,
      labelX: ex,
      labelY: ey + dy * LABEL_GAP,
      textAnchor: "middle",
      dominantBaseline: dy < 0 ? "auto" : "hanging",
    };
  }
  return {
    points: `${sx},${sy} ${ex},${ey} ${lx},${ey}`,
    labelX: lx + dx * LABEL_GAP,
    labelY: ey,
    textAnchor: dx < 0 ? "end" : "start",
    dominantBaseline: "central",
  };
}

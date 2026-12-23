import {
  deepestPoint,
  distanceInside,
  insetPolygon,
  type Point,
  type Polygon,
  polygonArea,
  polygonBounds,
  polygonCentroid,
} from "./geometry";

export type MeasureText = (
  text: string,
  size: number,
  strong: boolean
) => number;

export interface LabelLine {
  text: string;
  strong: boolean;
  width: number;
}

export interface CellLabel {
  /** Same key, same wrapping: the label can move instead of crossfading. */
  key: string;
  lines: LabelLine[];
  size: number;
  width: number;
  height: number;
  /** Centre of the label box. */
  x: number;
  y: number;
  /** 0 aligns lines left, 0.5 centres them. */
  align: number;
}

export const LINE_HEIGHT = 1.28;

/** Splits a name in two at the space that balances it best. */
function wrapName(name: string): [string, string] | null {
  const words = name.split(" ");
  let best: [string, string] | null = null;
  let bestLength = name.length;
  for (let i = 1; i < words.length; i++) {
    const first = words.slice(0, i).join(" ");
    const second = words.slice(i).join(" ");
    const length = Math.max(first.length, second.length);
    if (length < bestLength) {
      bestLength = length;
      best = [first, second];
    }
  }
  return best;
}

interface Variant {
  key: string;
  names: string[];
  value: boolean;
}

/** Fullest first. */
function labelVariants(name: string): Variant[] {
  const wrapped = wrapName(name);
  return [
    { key: "name+value", names: [name], value: true },
    ...(wrapped ? [{ key: "wrap+value", names: wrapped, value: true }] : []),
    { key: "name", names: [name], value: false },
    ...(wrapped ? [{ key: "wrap", names: wrapped, value: false }] : []),
  ];
}

function linesFor(
  variant: Variant,
  value: string,
  size: number,
  measure: MeasureText
): LabelLine[] {
  const line = (text: string, strong: boolean) => ({
    text,
    strong,
    width: measure(text, size, strong),
  });
  const names = variant.names.map((text) => line(text, true));
  return variant.value ? [...names, line(value, false)] : names;
}

export interface LabelOptions {
  name: string;
  value: string;
  /** Preferred size; smaller sizes are tried down to `minSize`. */
  size: number;
  minSize: number;
  padding: number;
  /** `summit` sits near the deepest spot, `centre` near the visual middle. */
  placement: "corner" | "centre" | "summit";
  measure: MeasureText;
}

/** Centre for a label box in a cell, or null when the box does not fit. */
function placeBox(
  polygon: Polygon,
  box: { width: number; height: number },
  { padding, placement }: LabelOptions
): Point | null {
  const bounds = polygonBounds(polygon);
  if (
    box.width + padding * 2 > bounds.width ||
    box.height + padding * 2 > bounds.height
  ) {
    return null;
  }
  const room = insetPolygon(polygon, padding, box);
  if (room.length === 0 || polygonArea(room) <= 0) {
    return null;
  }
  if (placement === "corner") {
    const { x, y } = polygonBounds(room);
    return { x, y };
  }
  // Part of the way out from the deepest spot there is still room on every
  // side, and lopsided cells no longer push their label into the wide end.
  const deepest = deepestPoint(polygon, box);
  const lean = placement === "summit" ? 0.75 : 0.5;
  const relaxed = insetPolygon(
    polygon,
    Math.max(padding, (deepest?.distance ?? 0) * lean),
    box
  );
  return relaxed.length > 0
    ? polygonCentroid(relaxed)
    : (deepest?.point ?? null);
}

/**
 * Picks the fullest label that fits the real shape of a cell: name and value,
 * the name on two lines, the name alone. Returns null when none fits, so a
 * label is never cut off.
 */
export function fitLabel(
  polygon: Polygon,
  options: LabelOptions
): CellLabel | null {
  const { name, value, measure } = options;
  const variants = labelVariants(name);
  for (const size of new Set([options.size, options.minSize])) {
    for (const variant of variants) {
      const lines = linesFor(variant, value, size, measure);
      const width = Math.max(...lines.map((line) => line.width));
      const height = lines.length * size * LINE_HEIGHT;
      const spot = placeBox(polygon, { width, height }, options);
      if (spot) {
        const align = options.placement === "corner" ? 0 : 0.5;
        return { key: variant.key, lines, size, width, height, align, ...spot };
      }
    }
  }
  return null;
}

/** Whether every corner of the label box is inside the polygon. */
export function labelInside(polygon: Polygon, label: CellLabel): boolean {
  return [-1, 1].every((sx) =>
    [-1, 1].every(
      (sy) =>
        distanceInside(polygon, {
          x: label.x + (sx * label.width) / 2,
          y: label.y + (sy * label.height) / 2,
        }) >= -1e-6
    )
  );
}

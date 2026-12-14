import {
  type CurveFactory,
  curveBasis,
  curveCatmullRom,
  curveLinear,
  curveMonotoneX,
  curveNatural,
  curveStep,
} from "d3-shape";

interface CurveEntry {
  factory: CurveFactory;
  name: string;
}

const NATURAL: CurveEntry = { factory: curveNatural, name: "curveNatural" };

/** Studio curve ids (`curve` control) → d3 factory + its import name. */
export const CURVES: Record<string, CurveEntry> = {
  natural: NATURAL,
  monotoneX: { factory: curveMonotoneX, name: "curveMonotoneX" },
  linear: { factory: curveLinear, name: "curveLinear" },
  step: { factory: curveStep, name: "curveStep" },
  basis: { factory: curveBasis, name: "curveBasis" },
  catmullRom: { factory: curveCatmullRom, name: "curveCatmullRom" },
};

export function curveFactory(id: string): CurveFactory {
  return (CURVES[id] ?? NATURAL).factory;
}

/** `import { curveX } from "d3-shape";` for a non-default curve, else null. */
export function curveImport(id: string, defaultId = "natural") {
  if (id === defaultId) {
    return null;
  }
  return `import { ${(CURVES[id] ?? NATURAL).name} } from "d3-shape";`;
}

/** `curve={curveX}` for a non-default curve, else null. */
export function curveProp(id: string, defaultId = "natural") {
  if (id === defaultId) {
    return null;
  }
  return `curve={${(CURVES[id] ?? NATURAL).name}}`;
}

/** Studio `fadeEdges` value → the `fadeEdges` prop. */
export function fadeEdgesValue(value: string): boolean | "left" | "right" {
  if (value === "none") {
    return false;
  }
  if (value === "left" || value === "right") {
    return value;
  }
  return true;
}

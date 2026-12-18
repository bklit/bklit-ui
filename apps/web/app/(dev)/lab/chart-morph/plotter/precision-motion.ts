import { cycle } from "@/components/design/precision-geometry";

export const still = 6;

function ease(t: number) {
  const p = Math.max(0, Math.min(1, t));
  return p * p * (3 - 2 * p);
}

// Travel at constant pen speed except for a short acceleration at either end.
function travel(t: number): number {
  const ramp = 0.12;
  if (t < ramp) {
    return (t * t) / (2 * ramp * (1 - ramp));
  }
  if (t > 1 - ramp) {
    return 1 - travel(1 - t);
  }
  return (t - ramp / 2) / (1 - ramp);
}

function pose(time: number, length: number, crest: number) {
  // Trace, return to the crest for inspection, then release in reverse.
  const progress = time < 3.6 ? time / 3.6 : Math.min(1, (cycle - time) / 2.5);
  const drawn = length * travel(progress);
  const focus = ease((time - 3.85) / 1.15) - ease((time - 8.05) / 0.85);
  const measure = ease((time - 5) / 0.45) - ease((time - 7.7) / 0.35);
  return { drawn, focus, measure, pen: drawn - (length - crest) * focus };
}

// The editable SVG owns the geometry. Locate the selected knot by x on its
// monotone trace so timing stays independent of the lengths of the bends.
function distanceAtX(trace: SVGPathElement, x: number, length: number) {
  let lo = 0;
  let hi = length;
  for (let i = 0; i < 20; i++) {
    const mid = (lo + hi) / 2;
    if (trace.getPointAtLength(mid).x < x) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return (lo + hi) / 2;
}

export function bindDrawing(svg: SVGSVGElement) {
  const trace = svg.querySelector<SVGPathElement>("[data-trace]");
  const gauge = svg.querySelector<SVGGElement>("[data-gauge]");
  const tangent = svg.querySelector<SVGGElement>("[data-tangent]");
  const result = svg.querySelector<SVGGElement>("[data-result]");
  const points = svg.querySelectorAll<SVGCircleElement>("[data-points] circle");
  const target = points[Number(gauge?.dataset.gauge)];
  if (!(trace && gauge && tangent && result && target)) {
    throw new Error("Incomplete Plotter drawing");
  }

  const length = trace.getTotalLength();
  const last = trace.getPointAtLength(length);
  const x = target.cx.baseVal.value;
  const y = target.cy.baseVal.value;
  const crest = distanceAtX(trace, x, length);
  const floor = Number(
    svg.querySelector<SVGGElement>("[data-baseline]")?.dataset.baseline
  );
  const columns = Array.from(
    svg.querySelectorAll<SVGPathElement>("[data-bar]"),
    (bar, i) => {
      const point = points[i];
      const center = Number(bar.dataset.bar);
      let previous = -1;
      return (front: number) => {
        const rise = ease(1 + (front - center) / 56);
        if (rise === previous) {
          return;
        }
        previous = rise;
        bar.style.visibility = rise ? "visible" : "hidden";
        bar.style.vectorEffect = "non-scaling-stroke";
        bar.setAttribute(
          "transform",
          `translate(0 ${floor * (1 - rise)}) scale(1 ${rise})`
        );
        if (point) {
          point.style.opacity = String(ease((rise - 0.94) / 0.06));
        }
      };
    }
  );

  let held = false;
  return (time: number) => {
    const { drawn, focus, measure, pen } = pose(time, length, crest);
    if (held && measure === 1) {
      return;
    }
    held = measure === 1;
    const tip = focus === 1 ? { x, y } : trace.getPointAtLength(pen);
    const before = trace.getPointAtLength(Math.max(0, pen - 0.5));
    const after = trace.getPointAtLength(Math.min(length, pen + 0.5));
    const angle =
      focus === 1
        ? 0
        : (Math.atan2(after.y - before.y, after.x - before.x) * 180) / Math.PI;
    const front = drawn === length ? last.x : tip.x;
    trace.style.clipPath =
      drawn === length
        ? "none"
        : `inset(-2px ${last.x - front}px -2px -2px) fill-box`;
    gauge.setAttribute("transform", `translate(${tip.x} ${tip.y})`);
    tangent.setAttribute("transform", `rotate(${angle})`);
    result.style.opacity = String(measure);
    for (const column of columns) {
      column(front);
    }
  };
}

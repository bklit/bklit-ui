// "One dataset, many treatments" (plotter, 560 × 440). Six values project
// straight down through a line, rounded bars and a highlighted area: the
// positions never move, only the treatment does — which is what a recipe is.
// The inspected source is illustrations/one-data-many-treatments.svg; this
// component derives the same geometry from the same numbers.

const XS = [176, 232, 288, 344, 400, 456] as const;
const VALUES = [20, 36, 28, 52, 44, 60] as const;
/** Baselines of the line, bars and area bands. */
const BASE = [152, 268, 384] as const;
const DATA_Y = 48;
const DOT_R = 3;
const BAR_HALF = 12;
const BAR_R = 6;
const DIM_X = 492;

const points = XS.map((x, i) => [x, VALUES[i] ?? 0] as const);
const polyline = (base: number) =>
  points.map(([x, v]) => `${x} ${base - v}`).join("L");

const guides = points
  .map(([x, v]) => {
    const [b0, b1, b2] = BASE;
    return `M${x} ${DATA_Y + 8}V${b0 - v - DOT_R}M${x} ${b0 - v + DOT_R}V${b1 - v}M${x} ${b1}V${b2 - v}`;
  })
  .join("");

const bars = points
  .map(([x, v]) => {
    const l = x - BAR_HALF;
    const r = x + BAR_HALF;
    const t = BASE[1] - v;
    return `M${l} ${BASE[1]}V${t + BAR_R}A${BAR_R} ${BAR_R} 0 0 1 ${l + BAR_R} ${t}H${r - BAR_R}A${BAR_R} ${BAR_R} 0 0 1 ${r} ${t + BAR_R}V${BASE[1]}`;
  })
  .join("");

const first = XS[0];
const last = XS.at(-1) ?? first;
const areaTop = polyline(BASE[2]);
const peak = VALUES.at(-1) ?? 0;
const peakTop = BASE[1] - peak;

const LABEL = {
  fill: "currentColor",
  stroke: "none",
  fontSize: 11,
} as const;

export function RecipesTreatmentsIllustration({
  className,
}: {
  className?: string;
}) {
  return (
    <svg
      aria-hidden
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth={1}
      viewBox="0 0 560 440"
    >
      <path d={guides} opacity={0.14} />
      <path d={BASE.map((b) => `M152 ${b}H480`).join("")} opacity={0.32} />

      <path d={`M${polyline(BASE[0])}`} />
      <g fill="currentColor" stroke="none">
        {points.map(([x, v]) => (
          <circle cx={x} cy={BASE[0] - v} key={x} r={DOT_R} />
        ))}
      </g>

      <path d={bars} />

      <path
        d={`M${areaTop}V${BASE[2]}H${first}Z`}
        fill="currentColor"
        fillOpacity={0.055}
        stroke="none"
      />
      <path
        d={`M${first} ${BASE[2]}V${BASE[2] - (VALUES[0] ?? 0)}L${points
          .slice(1)
          .map(([x, v]) => `${x} ${BASE[2] - v}`)
          .join("L")}V${BASE[2]}`}
      />

      <path
        d={`M${DIM_X} ${peakTop}V${BASE[1]}M${DIM_X - 4} ${peakTop + 4}l8 -8M${DIM_X - 4} ${BASE[1] + 4}l8 -8M${last + BAR_HALF + 8} ${peakTop}H${DIM_X + 8}M${DIM_X - 8} ${BASE[1]}H${DIM_X + 8}`}
        opacity={0.32}
      />

      <g {...LABEL} opacity={0.72} textAnchor="end">
        <text x={136} y={DATA_Y + 4}>
          Data
        </text>
        <text x={136} y={BASE[0] + 4}>
          Line
        </text>
        <text x={136} y={BASE[1] + 4}>
          Rounded bars
        </text>
        <text x={136} y={BASE[2] + 4}>
          Area
        </text>
      </g>
      <g {...LABEL} opacity={0.5} textAnchor="middle">
        {points.map(([x, v]) => (
          <text key={x} x={x} y={DATA_Y + 4}>
            {v}
          </text>
        ))}
      </g>
      <text {...LABEL} opacity={0.5} x={DIM_X + 8} y={peakTop + peak / 2 + 4}>
        {peak}
      </text>
    </svg>
  );
}

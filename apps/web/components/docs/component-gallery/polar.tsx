import { arc, Dial, dot, polar, repeat, Stroke, steps } from "./pen";

function sector(inner: number, outer: number, from: number, to: number) {
  return `${arc(outer, from, to)}L${polar(to, inner)}A${inner} ${inner} 0 0 0 ${polar(from, inner)}Z`;
}

export function Pie() {
  return (
    <>
      <Dial />
      {[
        [0, 138],
        [138, 188],
        [188, 286],
        [286, 360],
      ].map(([a = 0, b = 0], i) => (
        <g key={a}>
          <Stroke d={sector(58, 156, a + 2, b - 2)} />
          <Stroke
            d={repeat(4 + i * 4, (j) =>
              arc(58 + ((j + 1) * 98) / (5 + i * 4), a + 2, b - 2)
            )}
            tone="secondary"
          />
        </g>
      ))}
      <Stroke d="M280 197v46M257 220h46" tone="guide" />
    </>
  );
}

export function Sunburst() {
  const layers = [
    [0, 140, 248, 360],
    [0, 90, 140, 184, 218, 248, 332, 360],
    [0, 28, 48, 90, 116, 140, 184, 198, 218, 248, 275, 293, 332, 360],
  ];
  return (
    <>
      <Dial />
      {layers.map((cuts, i) =>
        cuts.slice(1).map((b, j) => {
          const r = 38 + 41 * i;
          const a = cuts[j] ?? 0;
          return (
            <g key={b}>
              <Stroke d={sector(r, r + 35, a + 1.6, b - 1.6)} />
              <Stroke
                d={repeat(((i + j) % 3) + 2, (k) =>
                  arc(r + 6 + k * 7, a + 1.6, b - 1.6)
                )}
                tone="secondary"
              />
            </g>
          );
        })
      )}
    </>
  );
}

export function Ring() {
  return (
    <>
      <Dial />
      {[99, 195, 146, 271, 315].map((angle, i) => {
        const r = 38 + i * 26;
        return (
          <g key={r}>
            <Stroke d={arc(r + 9, angle, 360)} tone="guide" />
            <Stroke d={sectorBand(r, angle)} />
            <Stroke
              d={repeat(3, (j) => arc(r + 4.5 * (1 + j), 0, angle))}
              tone="secondary"
            />
          </g>
        );
      })}
    </>
  );
}

function sectorBand(r: number, angle: number) {
  const flag = angle > 180 ? 1 : 0;
  return `${arc(r, 0, angle)}a9 9 0 0 0 ${polarDelta(angle, 18)}A${r + 18} ${r + 18} 0 ${flag} 0 ${polar(0, r + 18)}a9 9 0 0 0 0 18Z`;
}

function polarDelta(degrees: number, r: number) {
  const theta = (degrees * Math.PI) / 180;
  return `${(r * Math.sin(theta)).toFixed(1)} ${(-r * Math.cos(theta)).toFixed(1)}`;
}

export function Radial() {
  return (
    <>
      <Dial />
      <Stroke d={repeat(4, (i) => dot(280, 220, 45 + 36 * i))} tone="guide" />
      {steps(56).map((i) => {
        const a = (i * 360) / 56;
        const h =
          100 +
          29 * Math.sin((3 * a * Math.PI) / 180) +
          22 * Math.cos(i * 0.58) +
          9 * Math.sin(i * 12);
        return (
          <Stroke
            d={sector(45, h, a, a + 4.5)}
            key={a}
            tone={i % 4 === 0 ? "primary" : "secondary"}
          />
        );
      })}
      <Stroke d={dot(280, 220, 35)} />
    </>
  );
}

export function Radar() {
  const radii = [150, 93, 157, 115, 66, 139, 91];
  const polygon = (radius: (i: number) => number) =>
    `M${radii.map((_, i) => polar((360 * i) / 7, radius(i))).join("L")}Z`;
  return (
    <>
      <Dial />
      <Stroke
        d={
          repeat(5, (i) => polygon(() => 32 * (1 + i))) +
          repeat(7, (i) => `M280 220L${polar((360 * i) / 7, 160)}`)
        }
        tone="guide"
      />
      <Stroke
        d={repeat(18, (j) =>
          polygon(
            (i) =>
              (radii[i] ?? 0) * (1 - (j + 1) / 19) +
              ((radii[(i + 2) % 7] ?? 0) * (j + 1)) / 19
          )
        )}
        tone="secondary"
      />
      <Stroke
        d={
          polygon((i) => radii[i] ?? 0) +
          polygon((i) => radii[(i + 2) % 7] ?? 0)
        }
      />
      {radii.map((r, i) => (
        <circle
          cx={280}
          cy={220 - r}
          key={r}
          r={6}
          transform={`rotate(${(360 * i) / 7} 280 220)`}
          vectorEffect="non-scaling-stroke"
        />
      ))}
    </>
  );
}

export function Gauge() {
  return (
    <>
      <Stroke
        d={repeat(
          81,
          (i) =>
            `M${polar(i * 3 - 120, 204, 268)}L${polar(i * 3 - 120, i % 5 ? 196 : 180, 268)}`
        )}
        tone="secondary"
      />
      <Stroke
        d={arc(171, -120, 120, 268) + arc(132, -120, 120, 268)}
        tone="guide"
      />
      <Stroke
        d={repeat(9, (i) => arc(135 + i * 4, -120, 41, 268))}
        tone="secondary"
      />
      <Stroke
        d={
          arc(171, -120, 41, 268) +
          arc(132, -120, 41, 268) +
          dot(280, 268, 20) +
          dot(280, 268, 6)
        }
      />
      <Stroke
        d={`M${polar(11, 20, 268)}L${polar(41, 196, 268)}L${polar(71, 20, 268)}`}
      />
      <Stroke d="M236 347H324M280 337v20" tone="secondary" />
    </>
  );
}

export function Funnel() {
  return (
    <>
      <Stroke d="M280 36V402M80 58L220 382M480 58L340 382" tone="guide" />
      {steps(5).map((i) => {
        const w = 204 - i * 35;
        const y = 62 + i * 66;
        return (
          <g key={w}>
            <Stroke d={`M${280 - w} ${y}h${2 * w}l-27 50H${307 - w}Z`} />
            <Stroke
              d={repeat(
                8,
                (j) =>
                  `M${280 - w + 3 * (j + 1)} ${y + ((j + 1) * 50) / 9}H${280 + w - 3 * (j + 1)}`
              )}
              tone="secondary"
            />
          </g>
        );
      })}
    </>
  );
}

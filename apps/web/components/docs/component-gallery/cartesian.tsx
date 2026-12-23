import { box, dot, repeat, round, Scale, Stroke, steps } from "./pen";

// Each contour interpolates between the same five crests and the baseline.
function area(t: number) {
  const y = (h: number) => round(346 - h * t);
  return `M60 ${y(90)}C100 ${y(90)} 114 ${y(205)} 160 ${y(205)}S218 ${y(140)} 246 ${y(140)}S307 ${y(270)} 356 ${y(270)}S404 ${y(167)} 440 ${y(167)}S478 ${y(210)} 500 ${y(210)}`;
}

export function Area() {
  return (
    <>
      <Scale />
      <Stroke d={repeat(28, (i) => area((i + 1) / 29))} tone="secondary" />
      <Stroke d={`${area(1)}V346H60V256`} />
      <Stroke d="M356 48V346" tone="secondary" />
      <Stroke d={dot(356, 76, 8)} />
    </>
  );
}

const heights = [88, 135, 198, 156, 106, 174, 268, 233, 144, 198, 250];

function columns(values: number[], bottom: number) {
  return values.map((height, i) => {
    const x = 66 + i * 40;
    return (
      <g key={x}>
        <Stroke d={box(x, bottom - height, 28, height)} />
        <Stroke
          d={repeat(
            Math.floor((height - 1) / 7),
            (j) => `M${x} ${bottom - 7 * (j + 1)}h28`
          )}
          tone="secondary"
        />
      </g>
    );
  });
}

export function Bar() {
  return (
    <>
      <Scale />
      {columns(heights, 346)}
    </>
  );
}

export function Composed() {
  return (
    <>
      <Scale />
      {columns(
        heights.map((h) => Math.round(h * 0.57)),
        346
      )}
      <Stroke d={area(1)} />
      <Stroke
        d={
          dot(160, 141, 7) +
          dot(246, 206, 7) +
          dot(356, 76, 7) +
          dot(440, 179, 7)
        }
      />
    </>
  );
}

export function BoxPlot() {
  return (
    <>
      <Scale />
      {[232, 162, 206, 147, 225, 180].map((y, i) => {
        const x = 90 + i * 76;
        const h = 42 + (i % 3) * 9;
        return (
          <g key={x}>
            <Stroke
              d={`${box(x - 22, y - h, 44, 2 * h)}M${x - 22} ${y - 8}h44M${x} ${y - h}v-30m-12 0h24M${x} ${y + h}v37m-12 0h24`}
            />
            <Stroke
              d={repeat(8, (j) => `M${x - 17 + j * 5} ${y - 1}V${y + h - 5}`)}
              tone="secondary"
            />
            <Stroke d={dot(x, y - h - 51, 5)} />
          </g>
        );
      })}
    </>
  );
}

const bump = (distance: number, spread: number) =>
  Math.exp(-((distance / spread) ** 2) / 2);

/** Peaks per violin: [y, height, spread]. */
const violins = [
  [[262, 30, 26]],
  [
    [272, 30, 18],
    [170, 22, 22],
  ],
  [[214, 28, 34]],
  [
    [236, 31, 20],
    [128, 13, 26],
  ],
  [[160, 29, 30]],
] as const;

export function Violin() {
  return (
    <>
      <Scale />
      {violins.map((peaks, i) => {
        const x = 98 + i * 91;
        const width = (y: number) =>
          round(
            peaks.reduce((sum, [at, h, s]) => sum + h * bump(y - at, s), 0)
          );
        const top = Math.min(...peaks.map(([at, , s]) => at - 2.6 * s));
        const bottom = Math.max(...peaks.map(([at, , s]) => at + 2.6 * s));
        const count = Math.floor((bottom - top) / 6);
        const y = (j: number) => round(top + j * 6);
        const side = (sign: number) =>
          repeat(
            count + 1,
            (j) => `${j ? "L" : "M"}${round(x + sign * width(y(j)))} ${y(j)}`
          );
        return (
          <g key={x}>
            <Stroke
              d={repeat(
                count - 1,
                (j) =>
                  `M${round(x - width(y(j + 1)))} ${y(j + 1)}H${round(x + width(y(j + 1)))}`
              )}
              tone="secondary"
            />
            <Stroke d={`${side(-1)}${side(1)}`} />
            <Stroke d={dot(x, peaks[0][0], 5)} />
          </g>
        );
      })}
    </>
  );
}

export function Candlestick() {
  const prices = [
    302, 249, 216, 240, 278, 213, 150, 126, 185, 157, 100, 130, 79,
  ];
  return (
    <>
      <Scale />
      {prices.slice(1).map((close, i) => {
        const open = prices[i] ?? 0;
        const x = 82 + i * 36;
        const y = Math.min(close, open);
        const height = Math.abs(close - open);
        return (
          <g key={x}>
            <Stroke
              d={`${box(x - 11, y, 22, height)}M${x} ${y}v-${15 + (i % 3) * 5}M${x} ${y + height}v${21 + (i % 4) * 5}`}
            />
            {close < open && (
              <Stroke
                d={repeat(4, (j) => `M${x - 7 + j * 5} ${y}v${height}`)}
                tone="secondary"
              />
            )}
          </g>
        );
      })}
    </>
  );
}

export function Waterfall() {
  const levels = [346, 240, 174, 211, 160, 86, 124, 179, 134, 346];
  return (
    <>
      <Scale />
      {levels.slice(1).map((value, i) => {
        const x = 69 + i * 48;
        const start = levels[i] ?? 0;
        const y = Math.min(value, start);
        const h = Math.abs(start - value);
        return (
          <g key={x}>
            <Stroke d={box(x, y, 38, h)} />
            {i > 0 && <Stroke d={`M${x - 10} ${start}h10`} tone="secondary" />}
            <Stroke
              d={
                value < start
                  ? repeat(6, (j) => `M${x + 4 + j * 6} ${y}v${h}`)
                  : repeat(
                      Math.floor((h - 1) / 7),
                      (j) => `M${x} ${y + j * 7 + 7}h38`
                    )
              }
              tone="secondary"
            />
          </g>
        );
      })}
    </>
  );
}

export function Gantt() {
  return (
    <>
      <Stroke d={repeat(12, (i) => `M${60 + i * 40} 62V350`)} tone="guide" />
      {[
        [60, 144],
        [100, 190],
        [220, 146],
        [304, 78],
        [342, 128],
        [416, 84],
      ].map(([x = 0, w = 0], i) => {
        const y = 72 + i * 48;
        return (
          <g key={x}>
            <Stroke d={box(x, y, w, 30)} />
            <Stroke
              d={repeat(
                Math.ceil(w / 8) - 1,
                (j) => `M${x + (j + 1) * 8} ${y}v30`
              )}
              tone="secondary"
            />
          </g>
        );
      })}
      <Stroke
        d="M204 87h12v48h-4M290 135h14v32M366 183h16v23M382 231h18v32M470 279h12v32"
        tone="secondary"
      />
      <Stroke d="M264 48V373" />
      <Stroke
        d={
          dot(264, 42, 6) +
          repeat(45, (i) => `M${60 + i * 10} 364v${i % 4 ? 6 : 14}`)
        }
        tone="secondary"
      />
    </>
  );
}

export function Line() {
  return (
    <>
      <Scale />
      <Stroke
        d={repeat(
          13,
          (i) =>
            `M60 ${282 - i * 5}C120 ${282 - i * 5} 130 ${140 + i * 7} 190 ${140 + i * 7}S255 ${300 - i * 8} 306 ${300 - i * 8}S371 ${105 + i * 5} 423 ${105 + i * 5}S471 ${158 - i * 7} 500 ${158 - i * 7}`
        )}
        tone="secondary"
      />
      <Stroke
        d={
          area(1) +
          dot(160, 141, 7) +
          dot(246, 206, 7) +
          dot(356, 76, 7) +
          dot(440, 179, 7)
        }
      />
    </>
  );
}

export function Live() {
  const trace = (i: number) =>
    `M60 226L106 ${221 + i}L136 ${152 + i * 3}L182 ${291 - i * 3}L226 ${190 + i * 3}L262 222L310 ${80 + i * 5}L350 ${334 - i * 6}L394 ${187 + i * 3}L450 150`;
  return (
    <>
      <Scale />
      <Stroke d={repeat(13, (i) => trace(i + 1))} tone="secondary" />
      <Stroke d={trace(0)} />
      <Stroke d="M450 58V350" tone="guide" />
      <Stroke d={dot(450, 150, 7)} />
      <Stroke
        d={repeat(4, (i) => dot(450, 150, 15 + i * 8))}
        tone="secondary"
      />
    </>
  );
}

export function Particle() {
  return (
    <>
      <Scale />
      <Stroke d="M60 290C128 290 120 130 206 130S258 268 320 268" />
      {steps(3).map((layer) => (
        <Stroke
          d={repeat(68, (i) => {
            const t = i / 68;
            const spread = 10 + 88 * t;
            return dot(
              310 + t * 184 + spread * 0.3 * Math.cos(14 * i + layer),
              191 +
                77 * Math.cos(Math.PI * t) +
                spread * Math.sin(i * 8.13 + layer * 4),
              layer === 0 ? 3 : 2
            );
          })}
          key={layer}
          tone={layer === 0 ? "primary" : "secondary"}
        />
      ))}
    </>
  );
}

export function ProfitLoss() {
  const curve = (i: number) =>
    `M60 212Q115 ${-48 + i * 13} 170 212T280 212T390 212Q445 ${398 - i * 9} 500 212`;
  return (
    <>
      <Scale />
      <Stroke d="M48 212H512" tone="secondary" />
      <Stroke d={repeat(17, (i) => curve(i + 1))} tone="secondary" />
      <Stroke d={curve(0) + repeat(3, (i) => dot(170 + i * 110, 212, 6))} />
    </>
  );
}

export function Sparkline() {
  return (
    <>
      {steps(4).map((i) => {
        const y = 112 + i * 82;
        const trace = (j: number) =>
          `M60 ${y + j}C130 ${y - 10} 144 ${y - 92 + j * 6} 216 ${y - 24}S326 ${y + 14 - j * 7} 398 ${y - 12}S455 ${y - 65 + i * 28} 488 ${y - 36 + i * 17}`;
        return (
          <g key={y}>
            <Stroke d={`M56 ${y}H504`} tone="guide" />
            <Stroke d={trace(0)} />
            <Stroke d={repeat(5, (j) => trace(j + 1))} tone="secondary" />
            <Stroke d={dot(488, y - 36 + i * 17, 7)} />
          </g>
        );
      })}
    </>
  );
}

export function Scatter() {
  return (
    <>
      <Scale />
      <Stroke d={repeat(9, (i) => `M${80 + i * 50} 72V352`)} tone="guide" />
      <Stroke
        d={`M68 322L490 98${repeat(86, (i) => {
          const t = i / 86;
          return dot(
            80 + t * 410 + Math.sin(i * 8) * 15,
            304 - t * 190 + Math.sin(i * 5.75) * 47 + Math.cos(i * 4) * 30,
            4 + (i % 5)
          );
        })}`}
        tone="secondary"
      />
      <Stroke
        d={repeat(15, (i) =>
          dot(85 + i * 27, round(278 - 10 * i + Math.sin(20 * i) * 60), 7)
        )}
      />
      <Stroke d={`M60 142H382V352${dot(382, 142, 16)}${dot(382, 142, 7)}`} />
    </>
  );
}

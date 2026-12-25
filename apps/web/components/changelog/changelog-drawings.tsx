// Changelog covers, drawn with the same Plotter pen as the /charts plates (560×440, 1px strokes, three
// line weights). `pnpm --filter web changelog:covers` exports each one to public/changelog/<slug>.svg,
// which the Open Graph cards use.
import { geoDistance, geoGraticule, geoOrthographic, geoPath } from "d3-geo";
import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import {
  BoxPlot,
  Composed,
  Gantt,
  Particle,
  Scatter,
  Sparkline,
  Waterfall,
} from "@/components/docs/component-gallery/cartesian";
import { Heatmap } from "@/components/docs/component-gallery/fields";
import {
  arc,
  box,
  Dial,
  dot,
  polar,
  repeat,
  round,
  Scale,
  Stroke,
} from "@/components/docs/component-gallery/pen";
import { Gauge, Pie } from "@/components/docs/component-gallery/polar";

const wave = (x: number) =>
  215 - 62 * Math.sin((x - 60) / 58) - 34 * Math.sin((x - 60) / 131 + 0.6);
const poly = (from: number, to: number, y: (x: number) => number, step = 4) =>
  repeat(
    Math.floor((to - from) / step) + 1,
    (i) => `${i ? "L" : "M"}${from + i * step} ${round(y(from + i * step))}`
  );
const pill = (x: number, y: number, w: number, h: number, r = h / 2) =>
  `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
const ruler = repeat(45, (i) => `M${60 + i * 10} 364v${i % 5 ? 6 : 14}`);

/** A hexagon cut into convex cells by value, with contour lines up to each summit. */
const TERRAIN = [
  "170,40 225,40 280,166 248,227 84,249 60,212",
  "248,227 290,283 250,384 170,384 84,249",
  "280,166 225,40 390,40 411,73 333,171",
  "416,227 359,214 333,171 411,73 476,174",
  "248,227 280,166 333,171 359,214 338,261 296,283 290,283",
  "290,283 296,283 352,325 344,384 250,384",
  "378,303 338,261 359,214 416,227 427,253 403,295",
  "427,253 416,227 476,174 500,212 463,270",
  "352,325 374,312 414,346 390,384 344,384",
  "296,283 338,261 378,303 374,312 352,325",
  "403,295 427,253 463,270 432,319",
  "374,312 378,303 403,295 432,319 414,346",
].map((cell) => {
  const corners = cell.split(" ").map((c) => c.split(",").map(Number));
  const mean = (axis: 0 | 1) =>
    corners.reduce((sum, corner) => sum + (corner[axis] ?? 0), 0) /
    corners.length;
  const [cx, cy] = [mean(0), mean(1)];
  const radius =
    corners.reduce(
      (sum, [x = 0, y = 0]) => sum + Math.hypot(x - cx, y - cy),
      0
    ) / corners.length;
  /** The cell's outline, moved `by` units towards its middle. */
  const inset = (by: number) => {
    const k = 1 - by / radius;
    return `${corners
      .map(
        ([x = 0, y = 0], i) =>
          `${i ? "L" : "M"}${round(cx + (x - cx) * k)} ${round(cy + (y - cy) * k)}`
      )
      .join("")}Z`;
  };
  return { cx: round(cx), cy: round(cy), radius, inset };
});

function Terrain() {
  return (
    <>
      {TERRAIN.map(({ cx, cy, radius, inset }) => (
        <g key={`${cx} ${cy}`}>
          <Stroke d={inset(5)} />
          <Stroke
            d={repeat(Math.round((radius - 16) / 9), (i) => inset(14 + i * 9))}
            tone="secondary"
          />
        </g>
      ))}
      <Stroke
        d={repeat(45, (i) => `M${60 + i * 10} 400v${i % 5 ? 6 : 14}`)}
        tone="secondary"
      />
      <Stroke
        d="M170 40L60 212L170 384M390 40L500 212L390 384M60 212V414M500 212V414"
        tone="guide"
      />
    </>
  );
}

/** Nine charts share one frame: equal cells, equal gaps. */
function Package() {
  const at = (i: number) =>
    [142 + (i % 3) * 96, 82 + Math.floor(i / 3) * 96] as const;
  const marks = [
    (x: number, y: number) =>
      [22, 38, 30, 52, 44]
        .map((h, i) => box(x + 12 + i * 13, y + 72 - h, 8, h))
        .join(""),
    (x: number, y: number) => dot(x + 42, y + 42, 30) + dot(x + 42, y + 42, 18),
    (x: number, y: number) =>
      `M${x + 10} ${y + 60}C${x + 28} ${y + 60} ${x + 28} ${y + 22} ${x + 42} ${y + 30}S${x + 58} ${y + 62} ${x + 74} ${y + 20}`,
    (x: number, y: number) =>
      repeat(16, (i) =>
        box(x + 12 + (i % 4) * 16, y + 12 + Math.floor(i / 4) * 16, 12, 12)
      ),
    (x: number, y: number) =>
      repeat(
        6,
        (i) =>
          `M${x + 10} ${y + 68 - i * 8}Q${x + 42} ${y + 40 - i * 8} ${x + 74} ${y + 62 - i * 8}`
      ),
    (x: number, y: number) =>
      repeat(11, (i) =>
        dot(x + 14 + i * 5.6, y + 60 - i * 3.6 + 13 * Math.sin(i * 2.4), 3)
      ),
    (x: number, y: number) =>
      repeat(5, (i) => `M${x + 14 + i * 14} ${y + 16 + ((i * 7) % 13)}v44`) +
      repeat(5, (i) => box(x + 10 + i * 14, y + 26 + ((i * 7) % 13), 8, 20)),
    (x: number, y: number) =>
      repeat(24, (i) => {
        const a = (i / 24) * 2 * Math.PI;
        const r = 20 + 10 * Math.abs(Math.sin(i * 1.3));
        return `M${round(x + 42 + 12 * Math.cos(a))} ${round(y + 42 + 12 * Math.sin(a))}L${round(x + 42 + r * Math.cos(a))} ${round(y + 42 + r * Math.sin(a))}`;
      }),
    (x: number, y: number) =>
      repeat(4, (i) => box(x + 10 + i * 10, y + 14 + i * 15, 34, 9)),
  ];
  return (
    <>
      <Stroke d={box(130, 70, 300, 300)} />
      <Stroke d={repeat(9, (i) => box(...at(i), 84, 84))} tone="secondary" />
      <Stroke d={marks.map((m, i) => m(...at(i))).join("")} />
      <Stroke
        d={repeat(4, (i) => `M${136 + i * 96} 48v344M108 ${76 + i * 96}h344`)}
        tone="guide"
      />
    </>
  );
}

/** Every sample adds one small hill; stacked up, the hills are the violin's outline. */
function ViolinShape() {
  const samples = [
    120, 146, 162, 176, 190, 206, 228, 262, 318, 340, 358, 378, 404, 440,
  ];
  const hill = (x: number, at: number) =>
    42 * Math.exp(-(((x - at) / 27) ** 2));
  const width = (x: number) =>
    samples.reduce((sum, at) => sum + hill(x, at), 0);
  const slices = Array.from({ length: 105 }, (_, i) => 72 + i * 4);
  return (
    <>
      <Stroke
        d={`${poly(60, 500, (x) => 206 - width(x))}${poly(60, 500, (x) => 206 + width(x))}`}
      />
      <Stroke
        d={samples
          .map((at) =>
            poly(at - 52, at + 52, (x) => 206 - hill(x, at)).replace(
              "M",
              `M${at - 52} 206L`
            )
          )
          .join("")}
        tone="secondary"
      />
      <Stroke
        d={slices.map((x) => `M${x} ${round(206 + width(x))}V206`).join("")}
        tone="secondary"
      />
      <Stroke
        d={`M120 206H174M364 206H440${box(174, 196, 190, 20)}M228 190v32`}
      />
      <Stroke d={samples.map((at) => dot(at, 372, 4)).join("")} />
      <Stroke
        d={`M60 206H500M60 372H500${samples.map((at) => `M${at} 206V368`).join("")}`}
        tone="guide"
      />
    </>
  );
}

/** One command, routed to the three files it writes. */
function Command() {
  const xs = [76, 220, 364];
  return (
    <>
      <Stroke d={`${pill(76, 62, 408, 52, 10)}M96 80l9 8l-9 8M382 78v20`} />
      <Stroke
        d={repeat(24, (i) => `M${120 + i * 10} 82v${i % 7 === 5 ? 0 : 12}`)}
        tone="secondary"
      />
      <Stroke
        d={`M280 114V170M136 208V182a12 12 0 0 1 12-12H412a12 12 0 0 1 12 12V208M280 170V208${dot(280, 170, 5)}`}
      />
      {xs.map((x, i) => (
        <g key={x}>
          <Stroke d={`M${x} 208h92l28 28v134h-120ZM${x + 92} 208v28h28`} />
          <Stroke
            d={repeat(
              8,
              (j) =>
                `M${x + 14} ${254 + j * 13}h${[84, 58, 72, 40, 66, 84, 48, 30][(j + i * 3) % 8]}`
            )}
            tone="secondary"
          />
        </g>
      ))}
    </>
  );
}

/** Eleven measurements against one shared baseline. */
function Compare() {
  const w = [96, 148, 163, 187, 214, 236, 259, 291, 330, 372, 418];
  return (
    <>
      <Stroke d={repeat(9, (i) => `M${72 + i * 52} 56V352`)} tone="guide" />
      <Stroke d={w.map((v, i) => box(72, 62 + i * 27, v, 16)).join("")} />
      <Stroke
        d={w
          .slice(1)
          .map((v, i) =>
            repeat(
              Math.floor((v - 1) / 7),
              (j) => `M${79 + j * 7} ${89 + i * 27}v16`
            )
          )
          .join("")}
        tone="secondary"
      />
      <Stroke d={`M72 48V364M168 48V364${dot(168, 42, 6)}`} />
      <Stroke
        d={repeat(43, (i) => `M${72 + i * 10} 364v${i % 5 ? 6 : 14}`)}
        tone="secondary"
      />
    </>
  );
}

/** Light gathers where the wavefront crosses the area. */
function Reveal() {
  const front = 332;
  return (
    <>
      <Scale />
      <Stroke
        d={repeat(62, (i) => {
          const t = i / 61;
          const x = round(60 + (front - 60) * (1 - (1 - t) ** 2.4));
          return `M${x} ${round(wave(x))}V346`;
        })}
        tone="secondary"
      />
      <Stroke d={`${poly(60, front, wave)}M${front} 52V352`} />
      <Stroke
        d={
          repeat(5, (i) => dot(front, wave(front), 14 + i * 11)) +
          poly(front, 500, wave)
            .replaceAll("L", "M")
            .replace(/M([\d.]+) ([\d.]+)/g, "M$1 $2h1.5")
        }
        tone="secondary"
      />
      <Stroke d={dot(front, wave(front), 6)} />
    </>
  );
}

/** A ring that is solid up to its front and still dust past it. */
function Gather() {
  const front = 214;
  const noise = (i: number, salt: number) => {
    const v = Math.sin(i * 12.9898 + salt * 78.233) * 43_758.5453;
    return v - Math.floor(v);
  };
  /** Dust drifts further out, and gets finer, the longer it has to wait. */
  const dust = (count: number, salt: number, size: number) =>
    repeat(count, (i) => {
      const ahead = i / count;
      const [x, y] = polar(
        front + 4 + ahead * 138,
        112 + noise(i, salt) * 48 + ahead * (noise(i, salt + 1) * 78 - 26)
      )
        .split(" ")
        .map(Number) as [number, number];
      return dot(x, y, round(size * (1.2 - ahead * 0.6)));
    });
  return (
    <>
      <Stroke d={dot(280, 220, 112) + dot(280, 220, 160)} tone="guide" />
      <Dial />
      <Stroke
        d={repeat(
          Math.floor(front / 3),
          (i) => `M${polar(i * 3 + 1.5, 112)}L${polar(i * 3 + 1.5, 160)}`
        )}
        tone="secondary"
      />
      <Stroke d={dust(150, 3, 1.8)} tone="secondary" />
      <Stroke
        d={`${arc(112, 0, front)}L${polar(front, 160)}${arc(160, 0, front)}M${polar(0, 112)}L${polar(0, 160)}`}
      />
      <Stroke d={dust(60, 7, 3)} />
    </>
  );
}

const bayer = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
/** A real 4×4 Bayer threshold, fading from the line to the floor. */
function Dither() {
  const cells = { on: "", soft: "" };
  for (let c = 0; c < 44; c++) {
    const x = 60 + c * 10;
    const top = wave(x + 5);
    for (let y = Math.ceil((top + 4 - 56) / 10) * 10 + 56; y < 346; y += 10) {
      const level = 1 - (y - top) / (346 - top);
      const threshold =
        ((bayer[(c % 4) + 4 * (((y - 56) / 10) % 4)] ?? 0) + 0.5) / 16;
      if (level > threshold) {
        cells[level > 0.55 ? "on" : "soft"] += box(x + 1.5, y, 7, 7);
      }
    }
  }
  return (
    <>
      <Stroke d={poly(60, 500, wave)} />
      <Stroke d={cells.on} />
      <Stroke d={cells.soft} tone="secondary" />
      <Stroke d={ruler} tone="secondary" />
    </>
  );
}

/** One datum, led out to clear space. */
function Callout() {
  const x = 172;
  const y = round(wave(x));
  return (
    <>
      <Scale />
      <Stroke
        d={repeat(12, (i) =>
          poly(60, 500, (v) => 346 - ((346 - wave(v)) * (i + 1)) / 13)
        )}
        tone="secondary"
      />
      <Stroke d={`${poly(60, 500, wave)}${dot(x, y, 6)}${dot(x, y, 14)}`} />
      <Stroke
        d={`M${x + 10} ${y - 10}L236 72H292${pill(292, 50, 148, 44, 8)}M308 66h52M308 78h88`}
      />
      <Stroke d={dot(x, y, 24) + dot(x, y, 34)} tone="secondary" />
    </>
  );
}

/** Three layers keep their own thickness; one interval has no data. */
function Stacked() {
  const layer = (k: number) => (x: number) =>
    346 - ((346 - wave(x)) * k) / 3 - (k - 1) * 9 * Math.sin(x / 47 + k);
  const parts = (y: (x: number) => number) =>
    poly(60, 308, y) + poly(356, 500, y);
  return (
    <>
      <Scale />
      {[1, 2, 3].map((k) => (
        <g key={k}>
          <Stroke
            d={repeat(112, (i) => {
              const x = 60 + i * 4;
              const skip = (x > 308 && x < 356) || x > 500 || i % k;
              const low = k === 1 ? 346 : layer(k - 1)(x);
              return skip ? "" : `M${x} ${round(layer(k)(x))}V${round(low)}`;
            })}
            tone={k === 2 ? "guide" : "secondary"}
          />
          <Stroke d={parts(layer(k))} />
        </g>
      ))}
      <Stroke
        d={`M308 ${round(layer(3)(308))}V346M356 ${round(layer(3)(356))}V346`}
      />
    </>
  );
}

/** The same heights, carried across from one library to the other. */
function Migrate() {
  const h = [92, 164, 128, 226, 190];
  return (
    <>
      <Stroke
        d={h.map((v, i) => `M${64 + i * 36} ${346 - v}H${500}`).join("")}
        tone="guide"
      />
      <Stroke
        d={h.map((v, i) => box(64 + i * 36, 346 - v, 26, v)).join("")}
        tone="secondary"
      />
      <Stroke d={h.map((v, i) => box(324 + i * 36, 346 - v, 26, v)).join("")} />
      <Stroke
        d={h
          .map((v, i) =>
            repeat(
              Math.floor((v - 1) / 7),
              (j) => `M${324 + i * 36} ${346 - 7 * (j + 1)}h26`
            )
          )
          .join("")}
        tone="secondary"
      />
      <Stroke d="M280 84V372M254 216h44m-9-9l9 9l-9 9" />
      <Stroke d={ruler} tone="secondary" />
    </>
  );
}

/** Eight pull requests, one main line. */
function Merge() {
  const y = (i: number) => 80 + i * 40;
  const join = (i: number) => 176 + i * 30;
  return (
    <>
      <Stroke d={`M60 220H500${dot(500, 220, 8)}`} />
      {Array.from({ length: 8 }, (_, i) => (
        <g key={y(i)}>
          <Stroke d={dot(66, y(i), 6)} />
          {[0, 1, 2, 3].map((k) => (
            <Stroke
              d={`M72 ${y(i)}C${join(i) - 26 + k * 9} ${y(i)} ${join(i) - 10 + k * 12} 220 ${join(i) + 56 + k * 18} 220`}
              key={k}
              tone={k ? "secondary" : "primary"}
            />
          ))}
        </g>
      ))}
      <Stroke d={ruler} tone="secondary" />
    </>
  );
}

/** The screen inherits the frame's corner, less the bezel. */
function Phone() {
  const y = (x: number) =>
    214 - 40 * Math.sin((x - 206) / 23) - (x - 206) * 0.25;
  return (
    <>
      <Stroke d={pill(190, 40, 180, 352, 34)} />
      <Stroke d={pill(200, 50, 160, 332, 24)} />
      <Stroke d={`${pill(256, 60, 48, 10)}M252 370h56`} />
      <Stroke
        d={repeat(12, (i) =>
          poly(200, 360, (x) => 262 - ((262 - y(x)) * (i + 1)) / 13)
        )}
        tone="secondary"
      />
      <Stroke d={`${poly(200, 360, y)}M200 262H360`} />
      <Stroke
        d={
          repeat(7, (i) => {
            const h = [30, 44, 26, 58, 40, 66, 50][i] ?? 0;
            return box(212 + i * 20, 350 - h, 13, h);
          }) + dot(284, y(284), 6)
        }
      />
      <Stroke
        d="M190 28v-8h180v8M280 20v404M168 74H392M168 358H392"
        tone="guide"
      />
      <Stroke
        d={repeat(
          33,
          (i) =>
            `M150 ${56 + i * 10}h${i % 5 ? -6 : -14}M410 ${56 + i * 10}h${i % 5 ? 6 : 14}`
        )}
        tone="secondary"
      />
    </>
  );
}

/** The pill rides the axis, centred on the crosshair. */
function DatePill() {
  return (
    <>
      <Stroke
        d={repeat(12, (i) =>
          poly(60, 500, (v) => 300 - ((300 - wave(v) + 10) * (i + 1)) / 13)
        )}
        tone="secondary"
      />
      <Stroke
        d={`${poly(60, 500, (x) => wave(x) - 10)}M330 56V318${dot(330, wave(330) - 10, 7)}${dot(330, wave(330) - 10, 14)}`}
      />
      <Stroke
        d={
          pill(262, 318, 136, 48) +
          pill(270, 326, 120, 32) +
          "M294 342h28M330 342h36"
        }
      />
      <Stroke
        d={repeat(45, (i) =>
          i > 19 && i < 35 ? "" : `M${60 + i * 10} 336v${i % 5 ? 6 : 14}`
        )}
        tone="secondary"
      />
    </>
  );
}

/** Jagged settles into smooth, one pass at a time. */
function Smooth() {
  const n = 19;
  const y = (k: number) => (x: number) => {
    const t = k / (n - 1);
    const u = (x - 60) / 440;
    const saw = 2 * Math.abs(((u * 9) % 1) - 0.5) - 0.5;
    return (
      78 +
      k * 15 +
      44 * (1 - t) ** 1.6 * saw * 1.4 -
      26 * t * Math.sin(u * Math.PI * 2)
    );
  };
  return (
    <>
      <Stroke d={poly(60, 500, y(0)) + poly(60, 500, y(n - 1))} />
      <Stroke
        d={repeat(n - 2, (i) => poly(60, 500, y(i + 1)))}
        tone="secondary"
      />
      <Stroke
        d={repeat(45, (i) => `M${60 + i * 10} 384v${i % 5 ? 6 : 14}`)}
        tone="secondary"
      />
    </>
  );
}

const climb = (x: number) =>
  316 - 0.5 * (x - 60) + 24 * Math.sin((x - 60) / 36);
/** The forecast meets the goal at one point. */
function Goal() {
  const now = 280;
  const goal = 148;
  let hit = now;
  while (climb(hit) > goal) {
    hit += 1;
  }
  return (
    <>
      <Scale />
      <Stroke
        d={repeat(12, (i) =>
          poly(60, now, (v) => 346 - ((346 - climb(v)) * (i + 1)) / 13)
        )}
        tone="secondary"
      />
      <Stroke
        d={repeat(23, (i) => {
          const x = now + i * 10;
          return x > 500 ? "" : `M${x} ${round(climb(x))}V346`;
        })}
        tone="guide"
      />
      <Stroke
        d={`${poly(60, now, climb)}M${now} ${round(climb(now))}V346M48 ${goal}H512`}
      />
      <Stroke
        d={repeat(28, (i) => {
          const x = now + i * 8;
          return x > 494
            ? ""
            : `M${x} ${round(climb(x))}L${x + 4} ${round(climb(x + 4))}`;
        })}
      />
      <Stroke
        d={`${dot(now, climb(now), 6)}${dot(hit, goal, 6)}${dot(hit, goal, 15)}M${hit} ${goal + 15}V364`}
      />
    </>
  );
}

/** Stems leave one zero line in both directions. */
function Lollipop() {
  const v = [
    88, 132, 64, 146, -52, -96, -34, 74, 118, -78, -124, 58, 140, 96, -44, 108,
  ];
  return (
    <>
      <Stroke d={repeat(5, (i) => `M60 ${72 + i * 70}H500`)} tone="guide" />
      <Stroke
        d={`${v.map((h, i) => `M${70 + i * 28} 212V${212 - h}${dot(70 + i * 28, 212 - h - Math.sign(h) * 7, 7)}`).join("")}M48 212H512`}
      />
      <Stroke
        d={
          v
            .map((h, i) => dot(70 + i * 28, 212 - h - Math.sign(h) * 7, 12))
            .join("") + ruler
        }
        tone="secondary"
      />
    </>
  );
}

const lower = (x: number) => 228 + 58 * Math.sin((x - 60) / 74 + 0.4);
/** The hatch is exactly the distance between two lines. */
function Gap() {
  return (
    <>
      <Scale />
      <Stroke
        d={repeat(
          74,
          (i) =>
            `M${60 + i * 6} ${round(wave(60 + i * 6))}V${round(lower(60 + i * 6))}`
        )}
        tone="secondary"
      />
      <Stroke d={poly(60, 500, wave) + poly(60, 500, lower)} />
      <Stroke
        d={repeat(110, (i) => {
          const x = 60 + i * 4;
          return (wave(x) - lower(x)) * (wave(x + 4) - lower(x + 4)) < 0
            ? dot(x + 2, wave(x + 2), 6)
            : "";
        })}
      />
    </>
  );
}

/** Crosshair, dots and panel read from the same x. */
function Tooltip() {
  return (
    <>
      <Scale />
      <Stroke
        d={
          poly(60, 500, lower) +
          repeat(8, (i) => poly(60, 500, (x) => lower(x) + 8 + i * 8))
        }
        tone="secondary"
      />
      <Stroke
        d={`${poly(60, 500, wave)}M204 60V352${dot(204, wave(204), 7)}${dot(204, lower(204), 7)}`}
      />
      <Stroke
        d={dot(204, wave(204), 15) + dot(204, lower(204), 15)}
        tone="secondary"
      />
      <Stroke
        d={`${pill(228, 64, 150, 88, 10)}M244 84h52${dot(249, 108, 4)}M264 108h42M340 108h22${dot(249, 130, 4)}M264 130h56M346 130h16`}
      />
    </>
  );
}

/** A label appears only where its bar leaves room. */
function Labels() {
  const h = [70, 196, 118, 236, 52, 168, 214, 96];
  return (
    <>
      <Stroke d={repeat(5, (i) => `M60 ${72 + i * 70}H500`)} tone="guide" />
      <Stroke d={h.map((v, i) => box(64 + i * 55, 346 - v, 44, v)).join("")} />
      <Stroke
        d={h
          .map((v, i) => (v > 100 ? pill(70 + i * 55, 354 - v, 32, 16) : ""))
          .join("")}
      />
      <Stroke
        d={
          h
            .map((v, i) =>
              repeat(
                Math.max(0, Math.floor((v - (v > 100 ? 32 : 0)) / 7)),
                (j) => `M${64 + i * 55} ${346 - 7 * (j + 1)}h44`
              )
            )
            .join("") + ruler
        }
        tone="secondary"
      />
    </>
  );
}

/** One swatch, nine rules for filling it. */
function Patterns() {
  const s = 84;
  const fills = [
    (x: number, y: number) =>
      repeat(11, (i) => `M${x + 7 * (i + 1)} ${y}v${s}`),
    (x: number, y: number) =>
      repeat(23, (i) => {
        const k = 7 * (i + 1);
        return `M${x + Math.max(0, k - s)} ${y + Math.min(k, s)}L${x + Math.min(k, s)} ${y + Math.max(0, k - s)}`;
      }),
    (x: number, y: number) =>
      repeat(36, (i) =>
        dot(x + 12 + (i % 6) * 12, y + 12 + Math.floor(i / 6) * 12, 2.5)
      ),
    (x: number, y: number) =>
      repeat(5, (i) => dot(x + 42, y + 42, 7 * (i + 1))),
    (x: number, y: number) =>
      repeat(
        6,
        (i) => `M${x + 12 * (i + 1)} ${y}v${s}M${x} ${y + 12 * (i + 1)}h${s}`
      ),
    (x: number, y: number) =>
      repeat(
        8,
        (j) => `M${x} ${y + 10 + j * 9}${repeat(6, () => "l7 -6l7 6")}`
      ),
    (x: number, y: number) =>
      repeat(49, (i) =>
        box(
          x + 9 + (i % 7) * 10,
          y + 9 + Math.floor(i / 7) * 10,
          i % 3 ? 3 : 6,
          i % 3 ? 3 : 6
        )
      ),
    (x: number, y: number) =>
      repeat(7, (j) => `M${x} ${y + 12 + j * 10}q10.5 -9 21 0t21 0t21 0t21 0`),
    (x: number, y: number) =>
      repeat(11, (i) => `M${x} ${y + 7 * (i + 1)}h${s}`),
  ];
  const at = (i: number) =>
    [130 + (i % 3) * 108, 70 + Math.floor(i / 3) * 108] as const;
  return (
    <>
      <Stroke d={repeat(9, (i) => box(at(i)[0], at(i)[1], s, s))} />
      <Stroke d={fills.map((f, i) => f(...at(i))).join("")} tone="secondary" />
      <Stroke
        d={repeat(4, (i) => `M${118 + i * 108} 48v344M108 ${58 + i * 108}h344`)}
        tone="guide"
      />
    </>
  );
}

/** A curve and the handles that shape it. */
function Bezier() {
  const nodes = [
    [60, 290],
    [206, 130],
    [320, 262],
    [500, 92],
  ] as const;
  const handles = [
    [128, 290],
    [138, 130],
    [262, 130],
    [262, 262],
    [398, 262],
    [420, 92],
  ] as const;
  return (
    <>
      <Scale />
      <Stroke
        d={repeat(
          13,
          (i) =>
            `M60 ${290 + i * 4}C128 ${290 + i * 4} 138 ${130 + i * 13} 206 ${130 + i * 13}S262 ${262 + i * 4} 320 ${262 + i * 4}S420 ${92 + i * 16} 500 ${92 + i * 16}`
        )}
        tone="secondary"
      />
      <Stroke d="M60 290C128 290 138 130 206 130S262 262 320 262S420 92 500 92" />
      <Stroke
        d={`M60 290H128M138 130H262M262 262H398M420 92H500${nodes.map(([x, y]) => dot(x, y, 7)).join("")}${handles.map(([x, y]) => box(x - 4, y - 4, 8, 8)).join("")}`}
      />
    </>
  );
}

/** A straight fit through a range that never stops moving. */
function Band() {
  const mid = (x: number) => 284 - 0.36 * (x - 60) + 20 * Math.sin(x / 30);
  const half = (x: number) => 40 + 16 * Math.sin(x / 57);
  return (
    <>
      <Scale />
      <Stroke
        d={repeat(23, (i) =>
          poly(60, 500, (x) => mid(x) + half(x) * (1 - (i + 1) / 12))
        )}
        tone="secondary"
      />
      <Stroke
        d={`${poly(60, 500, (x) => mid(x) + half(x))}${poly(60, 500, (x) => mid(x) - half(x))}M48 288L512 121${dot(60, 283.7, 6)}${dot(500, 125.3, 6)}`}
      />
    </>
  );
}

/** Five hues, each overlapping its neighbours by the same amount. */
function Hues() {
  return (
    <>
      <Stroke d={repeat(5, (i) => dot(140 + i * 70, 212, 74))} />
      <Stroke
        d={repeat(5, (i) =>
          repeat(9, (j) => dot(140 + i * 70, 212, 74 - (j + 1) * 7.5))
        )}
        tone="secondary"
      />
      <Stroke
        d={`M48 212H512${repeat(5, (i) => `M${140 + i * 70} 116V350`)}`}
        tone="guide"
      />
      <Stroke d={ruler} tone="secondary" />
    </>
  );
}

/** The same series under four treatments. */
function Strips() {
  const y = (r: number) => (x: number) =>
    128 + r * 74 - (232 - wave(x)) * 0.3 - 18;
  const fills = [
    repeat(8, (i) =>
      poly(60, 500, (x) => y(0)(x) + ((134 - y(0)(x)) * (i + 1)) / 9)
    ),
    repeat(74, (i) => `M${60 + i * 6} ${round(y(1)(60 + i * 6))}V208`),
    repeat(44, (i) =>
      repeat(7, (j) =>
        274 - j * 8 > y(2)(65 + i * 10) + 4
          ? dot(65 + i * 10, 274 - j * 8, 2)
          : ""
      )
    ),
    repeat(22, (i) => {
      const top = y(3)(70 + i * 20);
      return box(62 + i * 20, round(top), 14, round(356 - top));
    }),
  ];
  return fills.map((fill, r) => (
    <g key={fill.slice(0, 24)}>
      <Stroke d={`${poly(60, 500, y(r))}M60 ${134 + r * 74}H500`} />
      <Stroke d={fill} tone="secondary" />
    </g>
  ));
}

/** Eleven runs from one starting line. */
function Lanes() {
  const end = [262, 236, 214, 190, 176, 158, 132, 120, 104, 88, 70];
  return (
    <>
      <Dial />
      <Stroke
        d={end.map((e, i) => arc(158 - i * 11, 0, e)).join("")}
        tone="secondary"
      />
      <Stroke
        d={
          arc(158, 0, 262) +
          arc(152, 0, 262) +
          `M${polar(0, 30)}L${polar(0, 170)}` +
          end
            .map((e, i) => {
              const [x = 0, y = 0] = polar(e, 158 - i * 11)
                .split(" ")
                .map(Number);
              return dot(x, y, 3.5);
            })
            .join("")
        }
      />
    </>
  );
}

/** Square and portrait are cut from the same centre. */
function Crop() {
  return (
    <>
      <Stroke d={box(60, 96, 440, 248)} tone="secondary" />
      <Stroke d={box(156, 96, 248, 248) + box(210.5, 46, 139, 348)} />
      <Stroke
        d={repeat(10, (i) =>
          poly(60, 500, (x) => 344 - ((344 - wave(x) - 14) * (i + 1)) / 11)
        )}
        tone="secondary"
      />
      <Stroke d={poly(156, 404, (x) => wave(x) + 14)} />
      <Stroke
        d="M156 96L404 344M404 96L156 344M280 28V412M40 220H520"
        tone="guide"
      />
    </>
  );
}

/** Rails and dividers meet at a rivet. */
function Rails() {
  const xs = [96, 218, 342, 464];
  const ys = [84, 164, 356];
  return (
    <>
      <Stroke
        d={`M96 44V396M464 44V396${ys.map((y) => `M48 ${y}H512`).join("")}`}
      />
      <Stroke d="M218 164V356M342 164V356" tone="secondary" />
      <Stroke
        d={ys
          .flatMap((y) =>
            xs
              .filter((x) => x === 96 || x === 464)
              .map((x) => box(x - 6, y - 6, 12, 12))
          )
          .join("")}
      />
      <Stroke
        d={repeat(
          26,
          (i) =>
            `M112 ${174 + i * 7}h90M234 ${174 + i * 7}h92M358 ${174 + i * 7}h90`
        )}
        tone="guide"
      />
      <Stroke
        d={`M118 118h96M118 134h58${pill(388, 112, 60, 24)}M118 64h30M392 64h14M416 64h14M440 64h8`}
        tone="secondary"
      />
    </>
  );
}

/** Loose cards settle onto one shared edge. */
function Skills() {
  const card = (x: number, y: number) =>
    `${pill(x, y, 196, 34, 6)}M${x + 14} ${y + 17}h60`;
  const off = [0, 34, 12, 48, 22, 6];
  return (
    <>
      <Stroke
        d={off.map((o, i) => card(56 + o, 72 + i * 48)).join("")}
        tone="secondary"
      />
      <Stroke
        d={`${off.map((_, i) => card(320, 72 + i * 48)).join("")}M308 52V376`}
      />
      <Stroke
        d={off.map((o, i) => `M${252 + o} ${89 + i * 48}H320`).join("")}
        tone="guide"
      />
      <Stroke
        d={off
          .map((_, i) => repeat(9, (j) => `M${418 + j * 9} ${82 + i * 48}v14`))
          .join("")}
        tone="secondary"
      />
    </>
  );
}

/** A gauge laid flat: filled notches up to the reading. */
function Linear() {
  return (
    <>
      <Stroke d={repeat(29, (i) => pill(62 + i * 15, 148, 9, 128, 4.5))} />
      <Stroke
        d={repeat(45, (i) => `M${60 + i * 10} 300v${i % 5 ? 6 : 14}`)}
        tone="secondary"
      />
      <Stroke
        d={repeat(41, (i) => {
          const c = i % 20;
          return c > 18
            ? ""
            : repeat(17, (j) => `M${62 + c * 15} ${156 + j * 7}h9`);
        })}
        tone="secondary"
      />
      <Stroke d={`M344 116V324${dot(344, 109, 7)}`} />
    </>
  );
}

const sites: [number, number][] = [
  [-3, 52],
  [8, 48],
  [31, 30],
  [74, 20],
  [18, -34],
  [-46, -23],
];
/** The /charts globe, turned `turn` degrees about its own axis. */
function Globe({ turn = 0 }: { turn?: number }) {
  const projection = geoOrthographic()
    .rotate([-15 + turn, -23, 24])
    .scale(158)
    .translate([280, 220]);
  const path = geoPath(projection).digits(1);
  const centre = projection.invert?.([280, 220]) ?? [0, 0];
  return (
    <>
      <Dial />
      <Stroke d={dot(280, 220, 158)} />
      <Stroke
        d={path(geoGraticule().step([12, 12]).precision(6)()) ?? ""}
        tone="secondary"
      />
      <Stroke
        d={
          path({
            type: "MultiLineString",
            coordinates: sites.slice(1).map((p) => [[-3, 52], p]),
          }) ?? ""
        }
      />
      {sites.map((site) => {
        if (geoDistance(site, centre) > Math.PI / 2) {
          return null;
        }
        const [x, y] = projection(site) ?? [0, 0];
        return <Stroke d={dot(x, y, 6) + dot(x, y, 12)} key={site[0]} />;
      })}
    </>
  );
}

const readings = [70, 118, 92, 150, 126, 164, 104, 138];
/** Each bar drops into its own column of a table, and one column is picked out. */
function Readable() {
  const x = (i: number) => 60 + i * 55;
  return (
    <>
      <Stroke
        d={
          repeat(4, (i) => `M60 ${76 + i * 46}H500`) +
          repeat(9, (i) => `M${x(i)} 214V376`)
        }
        tone="guide"
      />
      <Stroke
        d={readings
          .map((h, i) =>
            repeat(
              Math.floor(h / 7),
              (j) => `M${x(i) + 9} ${214 - 7 * (j + 1)}h37`
            )
          )
          .join("")}
        tone="secondary"
      />
      <Stroke
        d={readings.map((h, i) => box(x(i) + 9, 214 - h, 37, h)).join("")}
      />
      <Stroke d={repeat(4, (i) => `M60 ${244 + i * 44}H500`)} />
      <Stroke
        d={readings
          .map((h, i) =>
            repeat(3, (row) => {
              const width = round((h / 164) * (37 - row * 8));
              return `M${round(x(i) + 27.5 - width / 2)} ${266 + row * 44}h${width}`;
            })
          )
          .join("")}
        tone="secondary"
      />
      <Stroke d={pill(x(5) - 3, 38, 61, 350, 12)} />
    </>
  );
}

/** Carries the world map data, so it loads on its own. */
const Choropleth = dynamic(() =>
  import("@/components/docs/component-gallery/choropleth").then(
    (m) => m.Choropleth
  )
);

/** Cover drawing per post. A post without one falls back to its `image` file. */
export const changelogDrawings: Record<
  string,
  ComponentType<{ turn?: number }>
> = {
  "2026-12-25-accessible-charts": Readable,
  "2026-12-24-treemap-chart": Terrain,
  "2026-12-24-violin-charts": ViolinShape,
  "2026-12-24-particle-reveal": Gather,
  "2026-12-23-npm-package": Package,
  "2026-12-23-bklit-cli": Command,
  "2026-12-17-globe-chart": Globe,
  "2026-12-15-compare-and-benchmarks": Compare,
  "2026-12-12-shader-reveal": Reveal,
  "2026-12-07-waterfall-charts": Waterfall,
  "2026-12-07-dither": Dither,
  "2026-12-07-callouts": Callout,
  "2026-12-07-box-plots": BoxPlot,
  "2026-12-06-stacked-areas": Stacked,
  "2026-12-06-recharts-migration": Migrate,
  "2026-12-06-community-performance": Merge,
  "2026-12-05-react-native-chart-catalogue": Phone,
  "2026-12-03-gantt-chart": Gantt,
  "2026-11-14-projected-goal": Goal,
  "2026-11-14-particle-line": Particle,
  "2026-11-14-lollipop-bars": Lollipop,
  "2026-11-14-gap-fill": Gap,
  "2026-11-14-fixes-and-improvements": Smooth,
  "2026-11-14-date-pill": DatePill,
  "2026-11-09-pie-ticks": Pie,
  "2026-11-08-present-and-export": Crop,
  "2026-11-08-gauge-dials": Gauge,
  "2026-11-08-fixes-and-improvements": Smooth,
  "2026-11-08-choropleth-camera": Choropleth,
  "2026-11-07-react-native-charts": Phone,
  "2026-11-07-pattern-presets": Patterns,
  "2026-11-07-fixes-and-improvements": Smooth,
  "2026-11-07-composed-charts": Composed,
  "2026-10-31-built-on-d3": Bezier,
  "2026-10-23-sparklines": Sparkline,
  "2026-10-22-tooltips": Tooltip,
  "2026-10-22-smart-value-labels": Labels,
  "2026-10-22-scatter-jitter": Scatter,
  "2026-10-22-recipes": Strips,
  "2026-10-22-fixes-and-improvements": Smooth,
  "2026-10-21-palettes-and-catalogue": Hues,
  "2026-10-20-band-and-trend-line": Band,
  "2026-10-15-coss-redesign": Rails,
  "2026-10-15-benchmarks": Lanes,
  "2026-10-15-agent-skills": Skills,
  "2026-06-29-linear-gauge": Linear,
  "2026-06-11-heatmap-chart": Heatmap,
};

/** Drawings that turn instead of only tilting. */
export const turningDrawings = new Set(["2026-12-17-globe-chart"]);

/** The 560×440 drawing, centred on a wide (16:9) or native canvas. */
export function ChangelogDrawing({
  slug,
  wide,
  turn,
}: {
  slug: string;
  /** 16:9 canvas instead of the drawing's own. */
  wide?: boolean;
  /** Degrees a globe has turned. */
  turn?: number;
}) {
  const Drawing = changelogDrawings[slug];
  return Drawing ? (
    <svg
      aria-hidden="true"
      className="block w-full"
      data-plotter="component"
      fill="none"
      stroke="currentColor"
      strokeWidth="1"
      viewBox={wide ? "-111 0 782 440" : "24 12 512 416"}
    >
      <Drawing turn={turn} />
    </svg>
  ) : null;
}

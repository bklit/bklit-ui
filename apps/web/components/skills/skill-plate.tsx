import { cn } from "@/lib/utils";
import "./skill-plate.css";

const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const round = (x: number) => Math.round(x * 100) / 100;

// One set of sample times, a family of curves passing through them.
function Samples() {
  return (
    <>
      {range(9).map((column) => (
        <path
          d={`M${80 + column * 50} 66v302`}
          data-plotter-role="guide"
          key={column}
        />
      ))}
      {range(35).map((i) => {
        const t = i / 34;
        const a = round(252 - 106 * t);
        const b = round(330 - 225 * t);
        const c = round(246 - 104 * t);
        return (
          <path
            d={`M80 ${a}C145 ${a} 118 ${b} 180 ${b}S234 ${c} 280 ${c}S330 ${347 - i * 5} 380 ${347 - i * 5}S425 ${260 - i * 6} 480 ${260 - i * 6}`}
            data-plotter-role={
              i === 0 || i === 34 || i === 18 ? "primary" : "secondary"
            }
            key={i}
          />
        );
      })}
      {range(41).map((i) => (
        <path
          d={`M${80 + i * 10} 368v${i % 5 === 0 ? 14 : 6}`}
          data-plotter-role="secondary"
          key={i}
        />
      ))}
      {[146, 105, 142, 177, 56].map((cy, i) => (
        <circle cx={80 + 100 * i} cy={cy} key={cy} r="6" />
      ))}
    </>
  );
}

// An ellipse rotated in equal steps has two circular envelopes.
function Rosette() {
  return (
    <>
      {[54, 164].map((r) => (
        <circle cx="280" cy="220" data-plotter-role="guide" key={r} r={r} />
      ))}
      {range(48).map((i) => (
        <ellipse
          cx="280"
          cy="220"
          data-plotter-role={i % 12 === 0 ? "primary" : "secondary"}
          key={i}
          rx="164"
          ry="54"
          transform={`rotate(${i * 3.75} 280 220)`}
        />
      ))}
      {range(96).map((i) => (
        <path
          d={`M280 48v-${i % 12 === 0 ? 16 : 5}`}
          data-plotter-role="secondary"
          key={i}
          transform={`rotate(${i * 3.75} 280 220)`}
        />
      ))}
      <path d="M268 220h24M280 208v24" data-plotter-role="secondary" />
    </>
  );
}

// Each strand arrives at the same offset in a new channel.
function Channels() {
  return (
    <>
      {[2, 0, 1].map((dest, source) => (
        <g key={dest}>
          {range(15).map((i) => {
            const from = 86 + source * 108 + 4 * i;
            const to = 86 + dest * 108 + 4 * i;
            return (
              <path
                d={`M64 ${from}H115C${308 - i * 5} ${from} ${322 - i * 5} ${to} 445 ${to}H496`}
                data-plotter-role={i % 14 === 0 ? "primary" : "secondary"}
                key={i}
              />
            );
          })}
          {[54, 506].map((x) => (
            <path
              d={`M${x} ${78 + source * 108}v72`}
              data-plotter-role="secondary"
              key={x}
            />
          ))}
        </g>
      ))}
    </>
  );
}

// A crosshair locates one point on a polar profile.
function Bearing() {
  return (
    <>
      {[50, 100, 150, 180].map((r) => (
        <circle cx="280" cy="220" data-plotter-role="guide" key={r} r={r} />
      ))}
      {range(120).map((i) => (
        <path
          d={`M280 40v${i % 10 === 0 ? 18 : 6}`}
          data-plotter-role="secondary"
          key={i}
          transform={`rotate(${i * 3} 280 220)`}
        />
      ))}
      {range(24).map((i) => {
        const t = (i + 1) / 24;
        const p = (x: number, y: number) =>
          `${round(280 + x * t)} ${round(220 + y * t)}`;
        return (
          <path
            d={`M${p(90, -90)}C${p(158, -22)} ${p(32, -5)} ${p(65, 64)}S${p(-23, 172)} ${p(-54, 94)}S${p(-172, 42)} ${p(-134, -28)}S${p(-40, -26)} ${p(-22, -98)}S${p(53, -127)} ${p(90, -90)}Z`}
            data-plotter-role={i === 23 || i === 11 ? "primary" : "secondary"}
            key={i}
          />
        );
      })}
      <path
        d="M70 130H356M384 130H490M370 26V116M370 144V414"
        data-plotter-role="secondary"
      />
      <circle cx="370" cy="130" r="12" />
      <circle cx="370" cy="130" r="4" />
      <path d="M450 124v12M364 350h12" />
    </>
  );
}

const plates = {
  build: Samples,
  design: Rosette,
  migrate: Channels,
  vocabulary: Bearing,
};
export function SkillPlate({
  slug,
  className,
}: {
  slug: keyof typeof plates;
  className?: string;
}) {
  const Drawing = plates[slug];
  return (
    <svg
      aria-hidden="true"
      className={cn("pointer-events-none h-auto w-full select-none", className)}
      data-plotter="skill"
      fill="none"
      focusable="false"
      stroke="currentColor"
      strokeWidth="1"
      viewBox="32 8 496 424"
      xmlns="http://www.w3.org/2000/svg"
    >
      <Drawing />
    </svg>
  );
}

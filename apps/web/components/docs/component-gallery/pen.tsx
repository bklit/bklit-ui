export const steps = (n: number) => Array.from({ length: n }, (_, i) => i);
export const round = (n: number) => Math.round(n * 10) / 10;
export const repeat = (n: number, draw: (i: number) => string) =>
  steps(n).map(draw).join("");

export function Stroke({
  d,
  tone = "primary",
}: {
  d: string;
  tone?: "primary" | "secondary" | "guide";
}) {
  return (
    <path d={d} data-plotter-role={tone} vectorEffect="non-scaling-stroke" />
  );
}

export function dot(x: number, y: number, r: number) {
  return `M${round(x - r)} ${round(y)}a${r} ${r} 0 1 1 ${2 * r} 0a${r} ${r} 0 1 1 ${-2 * r} 0Z`;
}

export function box(x: number, y: number, w: number, h: number) {
  return `M${x} ${y}h${w}v${h}h${-w}Z`;
}

export function Scale() {
  return (
    <>
      <Stroke d={repeat(5, (i) => `M60 ${72 + i * 70}H500`)} tone="guide" />
      <Stroke
        d={repeat(45, (i) => `M${60 + i * 10} 364v${i % 5 ? 6 : 14}`)}
        tone="secondary"
      />
    </>
  );
}

export function polar(degrees: number, r: number, y = 220) {
  const a = (degrees * Math.PI) / 180;
  return `${round(280 + Math.sin(a) * r)} ${round(y - Math.cos(a) * r)}`;
}

export function arc(r: number, start: number, end: number, y = 220) {
  return `M${polar(start, r, y)}A${r} ${r} 0 ${end - start > 180 ? 1 : 0} 1 ${polar(end, r, y)}`;
}

export function Dial() {
  return (
    <Stroke
      d={repeat(
        96,
        (i) => `M${polar(i * 3.75, 183)}L${polar(i * 3.75, i % 8 ? 177 : 167)}`
      )}
      tone="secondary"
    />
  );
}

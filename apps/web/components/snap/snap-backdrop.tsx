import { type ReactNode, useId } from "react";
import type {
  SnapBackdropGuides,
  SnapBackdropPattern,
  SnapBackdrop as SnapBackdropSpec,
} from "@/lib/snap/themes";

interface Box {
  width: number;
  height: number;
  /** Card inset from every canvas edge. */
  inset: number;
}

function PatternTile({ pattern }: { pattern: SnapBackdropPattern }) {
  const s = pattern.size;
  const stroke = { stroke: pattern.color, strokeWidth: 1, fill: "none" };
  switch (pattern.kind) {
    case "dots":
      return (
        <circle
          cx={s / 2}
          cy={s / 2}
          fill={pattern.color}
          r={Math.max(0.75, s * 0.07)}
        />
      );
    case "grid":
      return <path d={`M${s} 0V${s}M0 ${s}H${s}`} {...stroke} />;
    case "diagonal":
      return (
        <path
          d={`M0 ${s}L${s} 0M${-s / 2} ${s / 2}L${s / 2} ${-s / 2}M${s / 2} ${s * 1.5}L${s * 1.5} ${s / 2}`}
          {...stroke}
        />
      );
    case "lines":
      return <path d={`M0 ${s - 0.5}H${s}`} {...stroke} />;
    default: {
      // "cross": small plus marks on a wide grid.
      const c = s / 2;
      const arm = Math.max(2.5, s * 0.12);
      return (
        <path
          d={`M${c - arm} ${c}H${c + arm}M${c} ${c - arm}V${c + arm}`}
          {...stroke}
        />
      );
    }
  }
}

function FadeMask({
  id,
  fade,
}: {
  id: string;
  fade: SnapBackdropPattern["fade"];
}) {
  const gradient =
    fade === "radial" ? (
      <radialGradient cx="50%" cy="50%" id={`${id}-g`} r="65%">
        <stop offset="0" stopColor="#fff" />
        <stop offset="1" stopColor="#000" />
      </radialGradient>
    ) : (
      <linearGradient
        id={`${id}-g`}
        x1="0"
        x2="0"
        y1={fade === "top" ? "0" : "1"}
        y2={fade === "top" ? "1" : "0"}
      >
        <stop offset="0" stopColor="#fff" />
        <stop offset="0.85" stopColor="#000" />
      </linearGradient>
    );
  return (
    <>
      {gradient}
      <mask id={id} maskContentUnits="objectBoundingBox">
        <rect fill={`url(#${id}-g)`} height="1" width="1" />
      </mask>
    </>
  );
}

function Guides({ guides, box }: { guides: SnapBackdropGuides; box: Box }) {
  const { width: w, height: h, inset: p } = box;
  const lines: ReactNode[] = [];
  const line = (key: string, d: string, dashed = false) =>
    lines.push(
      <path
        d={d}
        fill="none"
        key={key}
        stroke={guides.color}
        strokeDasharray={dashed ? "4 5" : undefined}
        strokeWidth={1}
      />
    );

  line("top", `M0 ${p}H${w}`);
  line("bottom", `M0 ${h - p}H${w}`);
  line("left", `M${p} 0V${h}`);
  line("right", `M${w - p} 0V${h}`);

  const columns = guides.columns ?? 0;
  for (let i = 1; i <= columns; i++) {
    const x = p + ((w - p * 2) * i) / (columns + 1);
    line(`col-${i}`, `M${x} 0V${h}`, true);
  }

  if (guides.geometry) {
    const cx = w / 2;
    const cy = h / 2;
    line("centre-x", `M${cx} 0V${h}`);
    line("centre-y", `M0 ${cy}H${w}`);
    // Diagonals out from each card corner to the canvas corner.
    line("d1", `M0 0L${p} ${p}`);
    line("d2", `M${w} 0L${w - p} ${p}`);
    line("d3", `M0 ${h}L${p} ${h - p}`);
    line("d4", `M${w} ${h}L${w - p} ${h - p}`);
    const r = Math.hypot(w / 2 - p, h / 2 - p) * 0.92;
    lines.push(
      <circle
        cx={cx}
        cy={cy}
        fill="none"
        key="circle"
        r={r}
        stroke={guides.color}
        strokeWidth={1}
      />
    );
  }
  return <>{lines}</>;
}

/** Corner marks sit above the card (they straddle its edge). */
export function SnapBackdropMarks({
  guides,
  width,
  height,
  inset,
}: { guides: SnapBackdropGuides } & Box) {
  if (!guides.marks) {
    return null;
  }
  const color = guides.markColor ?? guides.color;
  const p = inset;
  if (guides.marks === "node") {
    const size = 5;
    return (
      <svg
        aria-hidden
        className="pointer-events-none absolute inset-0"
        height={height}
        width={width}
      >
        {[
          [p, p],
          [width - p, p],
          [p, height - p],
          [width - p, height - p],
        ].map(([x = 0, y = 0]) => (
          <rect
            fill={color}
            height={size}
            key={`${x}-${y}`}
            width={size}
            x={x - size / 2}
            y={y - size / 2}
          />
        ))}
      </svg>
    );
  }
  const arm = Math.max(10, Math.min(24, p * 0.5));
  return (
    <svg
      aria-hidden
      className="pointer-events-none absolute inset-0"
      height={height}
      width={width}
    >
      {[
        [p, p],
        [width - p, height - p],
      ].map(([x = 0, y = 0]) => (
        <path
          d={`M${x - arm} ${y}H${x + arm}M${x} ${y - arm}V${y + arm}`}
          fill="none"
          key={`${x}-${y}`}
          stroke={color}
          strokeWidth={1}
        />
      ))}
    </svg>
  );
}

/** Stripe: a tilted light plane, colour bands riding its top edge. */
function Bands({
  bands,
  box,
  id,
}: {
  bands: NonNullable<SnapBackdropSpec["bands"]>;
  box: Box;
  id: string;
}) {
  const { width: w, height: h } = box;
  const slope = 0.12;
  // The plane's top edge rises left to right.
  const y0 = h * 0.74;
  const edge = (x: number) => y0 - x * slope;
  const bandHeight = h * 0.075;
  const startX = w * 0.62;
  return (
    <>
      <defs>
        <linearGradient id={`${id}-plane`} x1="0" x2="1" y1="0" y2="1">
          <stop offset="0" stopColor={bands.plane[0]} />
          <stop offset="1" stopColor={bands.plane[1]} />
        </linearGradient>
      </defs>
      <path
        d={`M0 ${edge(0)}L${w} ${edge(w)}V${h}H0Z`}
        fill={`url(#${id}-plane)`}
      />
      {bands.colors.map((color, i) => {
        const top = bandHeight * i;
        const x = startX + i * w * 0.06;
        return (
          <path
            d={`M${x} ${edge(x) + top}L${w} ${edge(w) + top}V${edge(w) + top + bandHeight}L${x} ${edge(x) + top + bandHeight}Z`}
            fill={color}
            key={color}
            opacity={0.92}
          />
        );
      })}
    </>
  );
}

/**
 * The theme's decoration between the canvas background and the card:
 * faded textures, drafting lines, colour bands. Pure SVG so the export
 * matches the screen.
 */
export function SnapBackdrop({
  backdrop,
  width,
  height,
  inset,
}: { backdrop: SnapBackdropSpec } & Box) {
  const id = `snap-bd-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const box = { width, height, inset };
  const { pattern, guides, bands } = backdrop;
  return (
    <svg
      aria-hidden
      className="pointer-events-none absolute inset-0"
      height={height}
      width={width}
    >
      {bands ? <Bands bands={bands} box={box} id={id} /> : null}
      {pattern ? (
        <>
          <defs>
            <pattern
              height={pattern.size}
              id={`${id}-p`}
              patternUnits="userSpaceOnUse"
              width={pattern.size}
            >
              <PatternTile pattern={pattern} />
            </pattern>
            {pattern.fade === "none" ? null : (
              <FadeMask fade={pattern.fade} id={`${id}-m`} />
            )}
          </defs>
          <rect
            fill={`url(#${id}-p)`}
            height={height}
            mask={pattern.fade === "none" ? undefined : `url(#${id}-m)`}
            width={width}
          />
        </>
      ) : null}
      {guides ? <Guides box={box} guides={guides} /> : null}
    </svg>
  );
}

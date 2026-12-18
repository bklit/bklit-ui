import type { PatternPresetId } from "@bklitui/ui/charts";
import type { CSSProperties } from "react";

/**
 * How series marks are filled. `line` charts always draw strokes; the fill
 * applies to areas and bars. `soft` is the Bklit homepage look: a 10% wash
 * that fades out at the plot edges.
 */
export type SnapFill =
  | "gradient"
  | "soft"
  | "solid"
  | "dither"
  | "pattern"
  | "outline";

export type SnapCurve = "monotone" | "natural" | "linear" | "step";

/** A brand mark drawn from SVG paths (monochrome, `currentColor`). */
export interface SnapLogo {
  viewBox: string;
  paths: { d: string; fillRule?: "evenodd" | "nonzero"; opacity?: number }[];
  /** Draw as strokes instead of fills (e.g. shadcn's slashes). */
  stroke?: number;
  /** A logo component from the site instead of paths. */
  component?: "bklit";
  /** Text mark instead of paths (rendered in the title font). */
  text?: string;
  /** Mark colour; defaults to the theme foreground. */
  color?: string;
}

/** Texture tiled over the canvas background, faded so it never competes. */
export interface SnapBackdropPattern {
  kind: "dots" | "grid" | "diagonal" | "lines" | "cross";
  color: string;
  /** Tile size in px. */
  size: number;
  /** Where the texture stays visible: centre, top/bottom edge, or everywhere. */
  fade: "radial" | "top" | "bottom" | "none";
}

/**
 * Drafting lines on the card's edges that run out to the canvas edge
 * (ray.so's partner frames).
 */
export interface SnapBackdropGuides {
  color: string;
  /** Corner decoration: plus marks (TL + BR) or small square nodes (all 4). */
  marks?: "cross" | "node";
  markColor?: string;
  /** Extra dashed columns between the card's vertical edges. */
  columns?: number;
  /** Diagonals, centre lines and a construction circle. */
  geometry?: boolean;
}

export interface SnapBackdrop {
  pattern?: SnapBackdropPattern;
  guides?: SnapBackdropGuides;
  /** A tilted light plane with colour bands across the bottom (Stripe). */
  bands?: { plane: [string, string]; colors: readonly string[] };
}

export interface SnapTheme {
  id: string;
  name: string;
  group: "brand" | "style";
  /** Outer canvas background (any CSS background). */
  background: string;
  /** Decoration drawn over the background, behind the card. */
  backdrop?: SnapBackdrop;
  /** Inner card. */
  surface: {
    background: string;
    border: string;
    radius: number;
    shadow?: string;
    /** Rule under the header, full card width (an editor title bar). */
    headerRule?: string;
  };
  /** Text colours inside the card. */
  foreground: string;
  muted: string;
  /** Series colours, in order. */
  colors: readonly string[];
  grid: string;
  /**
   * Whether the grid starts on (the user can still toggle it). Default: on,
   * unless the theme has a `plotPattern` (the texture is the plot's
   * background; grid lines over it are noise).
   */
  defaultGrid?: boolean;
  /** Faded texture behind the series, inside the plot. */
  plotPattern?: { id: PatternPresetId; color: string };
  fonts: { title: string; body: string; axis: string };
  /** Title weight / tracking: some themes want a light display face. */
  titleStyle?: CSSProperties;
  fill: SnapFill;
  /** Pattern presets per series when `fill` is `pattern`. */
  patterns?: readonly PatternPresetId[];
  /** Pattern tile scale (smaller = denser). Default: 1. */
  patternScale?: number;
  curve: SnapCurve;
  strokeWidth: number;
  /** Tooltip crosshair: solid line or dashed. */
  crosshair: "solid" | "dashed";
  logo?: SnapLogo;
  /** Swatch for the theme menu (outer, card, first series). */
  swatch: [string, string, string];
}

const CAL_SANS = "var(--font-cal-sans), ui-sans-serif, system-ui, sans-serif";
const GEIST = "var(--font-geist-sans), ui-sans-serif, system-ui, sans-serif";
const GEIST_MONO = "var(--font-geist-mono), ui-monospace, monospace";
const INTER = "var(--font-inter), ui-sans-serif, system-ui, sans-serif";
const SERIF = "var(--font-serif), ui-serif, Georgia, serif";

const LOGOS = {
  // Rendered with the site's own <BklitLogo /> (gradients and all).
  bklit: { viewBox: "0 0 112 179", paths: [], component: "bklit" },
  vercel: { viewBox: "0 0 24 24", paths: [{ d: "M12 2.5 23 21.5H1z" }] },
  stripe: {
    viewBox: "0 0 24 24",
    paths: [
      {
        d: "M13.976 9.15c-2.172-.806-3.356-1.426-3.356-2.409 0-.831.683-1.305 1.901-1.305 2.227 0 4.515.858 6.09 1.631l.89-5.494C18.252.975 15.697 0 12.165 0 9.667 0 7.589.654 6.104 1.872 4.56 3.147 3.757 4.992 3.757 7.218c0 4.039 2.467 5.76 6.476 7.219 2.585.92 3.445 1.574 3.445 2.583 0 .98-.84 1.545-2.354 1.545-1.875 0-4.965-.921-6.99-2.109l-.9 5.555C5.175 22.99 8.385 24 11.714 24c2.641 0 4.843-.624 6.328-1.813 1.664-1.305 2.525-3.236 2.525-5.732 0-4.128-2.524-5.851-6.594-7.305h.003z",
      },
    ],
  },
  cloudflare: {
    viewBox: "0 0 24 24",
    paths: [
      {
        d: "M16.5088 16.8447c.1475-.5068.0908-.9707-.1553-1.3154-.2246-.3164-.6045-.499-1.0615-.5205l-8.6592-.1123a.1559.1559 0 0 1-.1333-.0713c-.0283-.042-.0351-.0986-.021-.1553.0278-.084.1123-.1484.2036-.1562l8.7359-.1123c1.0351-.0489 2.1601-.8868 2.5537-1.9136l.499-1.3013c.0215-.0561.0293-.1128.0147-.168-.5625-2.5463-2.835-4.4453-5.5499-4.4453-2.5039 0-4.6284 1.6177-5.3876 3.8614-.4927-.3658-1.1187-.5625-1.794-.499-1.2026.119-2.1665 1.083-2.2861 2.2856-.0283.31-.0069.6128.0635.894C1.5683 13.171 0 14.7754 0 16.752c0 .1748.0142.3515.0352.5273.0141.083.0844.1475.1689.1475h15.9814c.0909 0 .1758-.0645.2032-.1553l.12-.4268zm2.7568-5.5634c-.0771 0-.1611 0-.2383.0112-.0566 0-.1054.0415-.127.0976l-.3378 1.1744c-.1475.5068-.0918.9707.1543 1.3164.2256.3164.6055.498 1.0625.5195l1.8437.1133c.0557 0 .1055.0263.1329.0703.0283.043.0351.1074.0214.1562-.0283.084-.1132.1485-.204.1553l-1.921.1123c-1.041.0488-2.1582.8867-2.5527 1.914l-.1406.3585c-.0283.0713.0215.1416.0986.1416h6.5977c.0771 0 .1474-.0489.169-.126.1122-.4082.1757-.837.1757-1.2803 0-2.6025-2.125-4.727-4.7344-4.727",
      },
    ],
    color: "#f6821f",
  },
  elevenlabs: {
    viewBox: "0 0 24 24",
    paths: [{ d: "M4.6035 0v24h4.9317V0zm9.8613 0v24h4.9317V0z" }],
  },
  supabase: {
    viewBox: "0 0 109 113",
    paths: [
      {
        d: "M63.7076 110.284C60.8481 113.885 55.0502 111.912 54.9813 107.314L53.9738 40.0627L99.1935 40.0627C107.384 40.0627 111.952 49.5228 106.859 55.9374L63.7076 110.284Z",
      },
      {
        d: "M45.317 2.07103C48.1765 -1.53037 53.9745 0.442937 54.0434 5.041L54.4849 72.2922H9.83113C1.64038 72.2922 -2.92775 62.8321 2.1655 56.4175L45.317 2.07103Z",
      },
    ],
    color: "#3ecf8e",
  },
  linear: {
    viewBox: "0 0 100 100",
    paths: [
      {
        d: "M12.927 16.371a1.47 1.47 0 0 0 .061 2.027l68.595 68.594c.555.555 1.446.59 2.026.062 10.058-9.152 16.372-22.348 16.372-37.018C99.98 22.402 77.579 0 49.945 0c-14.67 0-27.866 6.313-37.018 16.371M4.353 29.39a1.47 1.47 0 0 0 .309 1.648L68.943 95.32c.434.434 1.09.562 1.648.308a50 50 0 0 0 4.335-2.227c.834-.482.962-1.62.28-2.3L8.882 24.773c-.68-.68-1.818-.553-2.3.281a50 50 0 0 0-2.228 4.334m-3.9 18.407a1.48 1.48 0 0 1-.432-1.14q.2-2.986.74-5.866c.215-1.15 1.62-1.55 2.448-.722l56.703 56.704c.828.827.429 2.233-.722 2.448a50 50 0 0 1-5.865.74 1.48 1.48 0 0 1-1.14-.433zm3.48 13.963c-1.033-1.033-2.7-.143-2.322 1.268C6.221 80.22 19.761 93.76 36.954 98.37c1.41.379 2.3-1.289 1.268-2.322z",
      },
    ],
  },
  shadcn: {
    viewBox: "0 0 256 256",
    paths: [{ d: "M208 128 128 208" }, { d: "M192 40 40 192" }],
    stroke: 28,
  },
  paper: {
    viewBox: "33 1 18 24",
    paths: [
      {
        d: "M34.9805 23.975V2.97656H42.3299C46.6196 2.97656 49.4394 5.52637 49.4394 9.39608C49.4394 13.2658 46.6196 15.8156 42.3299 15.8156H38.4002V23.975H34.9805ZM38.4002 12.6959H42.3299C44.6098 12.6959 45.9597 11.436 45.9597 9.39608C45.9597 7.35623 44.6098 6.12633 42.3299 6.12633H38.4002V12.6959Z",
      },
    ],
  },
  cal: { viewBox: "0 0 0 0", paths: [], text: "Cal" },
} satisfies Record<string, SnapLogo>;

const NO_BORDER = "1px solid transparent";

export const SNAP_THEMES: readonly SnapTheme[] = [
  // ── Brands ────────────────────────────────────────────────────────────
  {
    // The bklit.com homepage chart: indigo + yellow, dotted plot, soft fills.
    id: "bklit",
    name: "Bklit",
    group: "brand",
    background: "#0e0e0e",
    backdrop: {
      pattern: {
        kind: "dots",
        color: "rgb(255 255 255 / 0.1)",
        size: 14,
        fade: "radial",
      },
    },
    surface: {
      background: "#141414",
      border: "1px solid rgb(255 255 255 / 0.06)",
      radius: 16,
    },
    foreground: "#f5f5f5",
    muted: "#8a8a8a",
    colors: ["#6366f1", "#facc15", "#a855f7", "#64748b", "#f5f5f5"],
    grid: "rgb(255 255 255 / 0.05)",
    plotPattern: { id: "dots", color: "rgb(255 255 255 / 0.1)" },
    fonts: { title: CAL_SANS, body: CAL_SANS, axis: CAL_SANS },
    titleStyle: { fontWeight: 600, letterSpacing: "-0.01em" },
    fill: "soft",
    curve: "natural",
    strokeWidth: 2,
    crosshair: "dashed",
    logo: LOGOS.bklit,
    swatch: ["#0e0e0e", "#141414", "#6366f1"],
  },
  {
    id: "vercel",
    name: "Vercel",
    group: "brand",
    background: "#000000",
    backdrop: {
      guides: {
        color: "rgb(255 255 255 / 0.12)",
        marks: "cross",
        markColor: "rgb(255 255 255 / 0.4)",
      },
    },
    surface: { background: "#000000", border: NO_BORDER, radius: 0 },
    foreground: "#ededed",
    muted: "#a1a1a1",
    colors: ["#ededed", "#ff4d8d", "#a78bfa", "#52d273", "#3b82f6"],
    grid: "rgb(255 255 255 / 0.08)",
    fonts: { title: GEIST, body: GEIST, axis: GEIST_MONO },
    titleStyle: { fontWeight: 600, letterSpacing: "-0.045em" },
    fill: "dither",
    curve: "linear",
    strokeWidth: 2,
    crosshair: "dashed",
    logo: LOGOS.vercel,
    swatch: ["#000000", "#000000", "#ededed"],
  },
  {
    id: "stripe",
    name: "Stripe",
    group: "brand",
    background: "#0d2240",
    backdrop: {
      bands: {
        plane: ["#f6f9fc", "#dfe5ec"],
        colors: ["#11efe3", "#1d4ed8", "#8b5cf6"],
      },
      guides: { color: "rgb(173 189 204 / 0.18)", columns: 3 },
    },
    surface: {
      background: "#16294a",
      border: "1px solid rgb(255 255 255 / 0.08)",
      radius: 10,
      shadow: "0 8px 20px -12px rgb(3 10 25 / 0.3)",
    },
    foreground: "#ffffff",
    muted: "#8fa3bd",
    colors: ["#80e9ff", "#7a73ff", "#ff80ff", "#11efe3", "#ffd848"],
    grid: "rgb(255 255 255 / 0.07)",
    fonts: { title: INTER, body: INTER, axis: INTER },
    titleStyle: { fontWeight: 500, letterSpacing: "-0.02em" },
    fill: "gradient",
    curve: "monotone",
    strokeWidth: 2,
    crosshair: "solid",
    logo: LOGOS.stripe,
    swatch: ["#0d2240", "#16294a", "#80e9ff"],
  },
  {
    id: "cloudflare",
    name: "Cloudflare",
    group: "brand",
    background: "#0d0d0d",
    backdrop: { guides: { color: "#262626" } },
    surface: {
      background: "#111111",
      border: "1px solid #262626",
      radius: 0,
      headerRule: "1px solid #262626",
    },
    foreground: "#ededed",
    muted: "#7d7d7d",
    colors: ["#f6821f", "#fbad41", "#a78bfa", "#38bdf8", "#ededed"],
    grid: "rgb(255 255 255 / 0.06)",
    fonts: { title: GEIST_MONO, body: GEIST_MONO, axis: GEIST_MONO },
    titleStyle: { fontWeight: 500, letterSpacing: "-0.02em" },
    fill: "gradient",
    curve: "linear",
    strokeWidth: 1.5,
    crosshair: "dashed",
    logo: LOGOS.cloudflare,
    swatch: ["#0d0d0d", "#111111", "#f6821f"],
  },
  {
    id: "elevenlabs",
    name: "ElevenLabs",
    group: "brand",
    background: "#111111",
    backdrop: {
      guides: {
        color: "#2a2a2a",
        marks: "node",
        markColor: "#f5f5f5",
        geometry: true,
      },
    },
    surface: {
      background: "#111111",
      border: "1px solid #2e2e2e",
      radius: 32,
    },
    foreground: "#f5f5f5",
    muted: "#8c8c8c",
    colors: ["#fef3a0", "#f4a39a", "#9ff0dc", "#f5f5f5", "#a5b4fc"],
    grid: "rgb(255 255 255 / 0.06)",
    fonts: { title: INTER, body: INTER, axis: GEIST_MONO },
    titleStyle: { fontWeight: 500, letterSpacing: "-0.025em" },
    fill: "gradient",
    curve: "monotone",
    strokeWidth: 2,
    crosshair: "solid",
    logo: LOGOS.elevenlabs,
    swatch: ["#111111", "#111111", "#fef3a0"],
  },
  {
    id: "supabase",
    name: "Supabase",
    group: "brand",
    background: "#121212",
    backdrop: {
      pattern: {
        kind: "dots",
        color: "rgb(62 207 142 / 0.28)",
        size: 16,
        fade: "top",
      },
    },
    surface: {
      background: "#171717",
      border: "1px solid #2e2e2e",
      radius: 12,
    },
    foreground: "#ededed",
    muted: "#8f8f8f",
    colors: ["#3ecf8e", "#ededed", "#a78bfa", "#f59e0b", "#60a5fa"],
    grid: "rgb(255 255 255 / 0.06)",
    fonts: { title: GEIST, body: GEIST, axis: GEIST_MONO },
    titleStyle: { fontWeight: 500, letterSpacing: "-0.03em" },
    fill: "gradient",
    curve: "monotone",
    strokeWidth: 2,
    crosshair: "solid",
    logo: LOGOS.supabase,
    swatch: ["#121212", "#171717", "#3ecf8e"],
  },
  {
    id: "shadcn",
    name: "shadcn/ui",
    group: "brand",
    background: "#fafafa",
    backdrop: {
      pattern: {
        kind: "grid",
        color: "rgb(0 0 0 / 0.06)",
        size: 32,
        fade: "radial",
      },
    },
    surface: {
      background: "#ffffff",
      border: "1px solid rgb(0 0 0 / 0.08)",
      radius: 12,
      shadow: "0 1px 2px rgb(0 0 0 / 0.04)",
    },
    foreground: "#09090b",
    muted: "#71717a",
    colors: ["#e76e50", "#2a9d90", "#274754", "#e8c468", "#f4a462"],
    grid: "rgb(0 0 0 / 0.06)",
    fonts: { title: GEIST, body: GEIST, axis: GEIST },
    titleStyle: { fontWeight: 600, letterSpacing: "-0.025em" },
    fill: "gradient",
    curve: "monotone",
    strokeWidth: 2,
    crosshair: "dashed",
    logo: LOGOS.shadcn,
    swatch: ["#fafafa", "#ffffff", "#e76e50"],
  },
  {
    id: "cal",
    name: "Cal.com",
    group: "brand",
    background: "#f4f4f4",
    backdrop: {
      pattern: {
        kind: "dots",
        color: "rgb(0 0 0 / 0.16)",
        size: 12,
        fade: "radial",
      },
    },
    surface: {
      background: "#ffffff",
      border: "1px solid rgb(0 0 0 / 0.07)",
      radius: 18,
      shadow: "0 1px 2px rgb(0 0 0 / 0.04), 0 4px 12px -6px rgb(0 0 0 / 0.05)",
    },
    foreground: "#111111",
    muted: "#6b7280",
    colors: ["#111111", "#9ca3af", "#d1d5db", "#4b5563", "#e5e7eb"],
    grid: "rgb(0 0 0 / 0.06)",
    fonts: { title: CAL_SANS, body: INTER, axis: INTER },
    titleStyle: { fontWeight: 600, letterSpacing: "-0.02em" },
    fill: "solid",
    curve: "monotone",
    strokeWidth: 2,
    crosshair: "solid",
    logo: LOGOS.cal,
    swatch: ["#f4f4f4", "#ffffff", "#111111"],
  },
  {
    id: "linear",
    name: "Linear",
    group: "brand",
    background: "#08090a",
    backdrop: {
      pattern: {
        kind: "diagonal",
        color: "rgb(255 255 255 / 0.06)",
        size: 10,
        fade: "bottom",
      },
    },
    surface: {
      background: "#0f1011",
      border: "1px solid #23252a",
      radius: 16,
      shadow: "0 8px 20px -12px rgb(0 0 0 / 0.3)",
    },
    foreground: "#f7f8f8",
    muted: "#8a8f98",
    colors: ["#8d8ff6", "#5e6ad2", "#c4b5fd", "#4cb782", "#f2994a"],
    grid: "rgb(255 255 255 / 0.06)",
    fonts: { title: INTER, body: INTER, axis: INTER },
    titleStyle: { fontWeight: 600, letterSpacing: "-0.022em" },
    fill: "gradient",
    curve: "monotone",
    strokeWidth: 2,
    crosshair: "solid",
    logo: LOGOS.linear,
    swatch: ["#08090a", "#0f1011", "#8d8ff6"],
  },
  {
    id: "paper",
    name: "Paper",
    group: "brand",
    background: "#edebe1",
    backdrop: {
      pattern: {
        kind: "dots",
        color: "rgb(0 0 0 / 0.18)",
        size: 6,
        fade: "bottom",
      },
    },
    surface: {
      background: "#f7f6f0",
      border: "1px solid rgb(0 0 0 / 0.08)",
      radius: 0,
    },
    foreground: "#222222",
    muted: "#6f6d66",
    // CMYK, printed as halftone dither.
    colors: ["#00a0dc", "#e5007d", "#ffcc00", "#222222", "#6f6d66"],
    grid: "rgb(0 0 0 / 0.07)",
    fonts: { title: INTER, body: INTER, axis: GEIST_MONO },
    titleStyle: { fontWeight: 500, letterSpacing: "-0.03em" },
    fill: "dither",
    curve: "monotone",
    strokeWidth: 1.5,
    crosshair: "dashed",
    logo: LOGOS.paper,
    swatch: ["#edebe1", "#f7f6f0", "#e5007d"],
  },
  // ── Styles ────────────────────────────────────────────────────────────
  {
    id: "dotmatrix",
    name: "Dot matrix",
    group: "style",
    background: "#171717",
    backdrop: {
      pattern: {
        kind: "dots",
        color: "rgb(255 255 255 / 0.12)",
        size: 8,
        fade: "radial",
      },
    },
    surface: { background: "#171717", border: NO_BORDER, radius: 0 },
    foreground: "#f5f5f5",
    muted: "#a3a3a3",
    colors: ["#6b9cff", "#b07cf6", "#2ec4d6", "#3ecf8e", "#f5b324"],
    grid: "rgb(255 255 255 / 0.07)",
    fonts: { title: GEIST_MONO, body: GEIST_MONO, axis: GEIST_MONO },
    titleStyle: { fontWeight: 700, letterSpacing: "-0.02em" },
    fill: "pattern",
    patterns: ["dots", "dots", "dots", "dots", "dots"],
    patternScale: 0.6,
    curve: "step",
    strokeWidth: 1.5,
    crosshair: "dashed",
    swatch: ["#171717", "#171717", "#6b9cff"],
  },
  {
    id: "dither",
    name: "Dither",
    group: "style",
    background: "#0d0d0c",
    backdrop: {
      pattern: {
        kind: "cross",
        color: "rgb(255 255 255 / 0.14)",
        size: 28,
        fade: "radial",
      },
    },
    surface: {
      background: "#151513",
      border: "1px solid #262623",
      radius: 14,
    },
    foreground: "#f1efe9",
    muted: "#8c8a83",
    colors: ["#ff7a2f", "#f1efe9", "#ffd166", "#5ec2b7", "#e05d5d"],
    grid: "rgb(255 255 255 / 0.07)",
    fonts: { title: GEIST_MONO, body: GEIST_MONO, axis: GEIST_MONO },
    titleStyle: {
      fontWeight: 500,
      letterSpacing: "0.01em",
      textTransform: "uppercase",
    },
    fill: "dither",
    curve: "step",
    strokeWidth: 2,
    crosshair: "dashed",
    swatch: ["#0d0d0c", "#151513", "#ff7a2f"],
  },
  {
    id: "pattern",
    name: "Pattern",
    group: "style",
    background: "#0a1412",
    backdrop: {
      pattern: {
        kind: "diagonal",
        color: "rgb(52 211 153 / 0.14)",
        size: 8,
        fade: "radial",
      },
    },
    surface: {
      background: "#0c1210",
      border: "1px solid #1c2623",
      radius: 18,
    },
    foreground: "#e8f2ee",
    muted: "#83958e",
    colors: ["#34d399", "#a7f3d0", "#60a5fa", "#fbbf24", "#f87171"],
    grid: "rgb(255 255 255 / 0.06)",
    fonts: { title: CAL_SANS, body: CAL_SANS, axis: CAL_SANS },
    fill: "pattern",
    patterns: [
      "diagonal-up",
      "dots",
      "diagonal-down",
      "grid-dotted",
      "horizontal",
    ],
    curve: "monotone",
    strokeWidth: 2,
    crosshair: "solid",
    swatch: ["#0a1412", "#0c1210", "#34d399"],
  },
  {
    id: "ink",
    name: "Ink",
    group: "style",
    background: "#e8e6e1",
    backdrop: {
      pattern: {
        kind: "grid",
        color: "rgb(0 0 0 / 0.06)",
        size: 20,
        fade: "radial",
      },
    },
    surface: {
      background: "#fbfaf7",
      border: "1px solid rgb(0 0 0 / 0.08)",
      radius: 18,
      shadow: "0 1px 2px rgb(0 0 0 / 0.04), 0 4px 12px -6px rgb(0 0 0 / 0.06)",
    },
    foreground: "#1c1b19",
    muted: "#7a776f",
    colors: ["#1c1b19", "#9a968c", "#c9c5bb", "#5b5852", "#d8d4ca"],
    grid: "rgb(0 0 0 / 0.07)",
    fonts: { title: CAL_SANS, body: CAL_SANS, axis: CAL_SANS },
    fill: "solid",
    curve: "monotone",
    strokeWidth: 2,
    crosshair: "solid",
    swatch: ["#e8e6e1", "#fbfaf7", "#1c1b19"],
  },
  {
    id: "newsprint",
    name: "Newsprint",
    group: "style",
    background: "#d9cfbb",
    backdrop: {
      pattern: {
        kind: "lines",
        color: "rgb(60 40 20 / 0.1)",
        size: 6,
        fade: "none",
      },
    },
    surface: {
      background: "#f4eedf",
      border: "1px solid rgb(60 40 20 / 0.18)",
      radius: 4,
    },
    foreground: "#231c14",
    muted: "#6f6454",
    colors: ["#c0392b", "#231c14", "#8b7d68", "#2e6f95", "#d4a017"],
    grid: "rgb(35 28 20 / 0.12)",
    fonts: { title: SERIF, body: SERIF, axis: SERIF },
    titleStyle: { fontWeight: 600, letterSpacing: "-0.01em" },
    fill: "outline",
    curve: "linear",
    strokeWidth: 2,
    crosshair: "dashed",
    swatch: ["#d9cfbb", "#f4eedf", "#c0392b"],
  },
  {
    id: "terminal",
    name: "Terminal",
    group: "style",
    background: "#020402",
    backdrop: {
      pattern: {
        kind: "lines",
        color: "rgb(74 222 128 / 0.07)",
        size: 4,
        fade: "none",
      },
    },
    surface: {
      background: "#050a05",
      border: "1px solid rgb(74 222 128 / 0.22)",
      radius: 10,
    },
    foreground: "#b8f5c8",
    muted: "#4f8a5e",
    colors: ["#4ade80", "#facc15", "#38bdf8", "#f472b6", "#fb923c"],
    grid: "rgb(74 222 128 / 0.1)",
    fonts: { title: GEIST_MONO, body: GEIST_MONO, axis: GEIST_MONO },
    titleStyle: { fontWeight: 400 },
    fill: "dither",
    curve: "step",
    strokeWidth: 1.5,
    crosshair: "dashed",
    swatch: ["#020402", "#050a05", "#4ade80"],
  },
  {
    id: "candy",
    name: "Candy",
    group: "style",
    background:
      "linear-gradient(135deg, #ff6aa2 0%, #ff9a5a 45%, #ffd36a 100%)",
    backdrop: {
      pattern: {
        kind: "dots",
        color: "rgb(255 255 255 / 0.35)",
        size: 14,
        fade: "bottom",
      },
    },
    surface: {
      background: "#141015",
      border: "1px solid #2a2229",
      radius: 20,
      shadow: "0 8px 20px -12px rgb(80 0 40 / 0.25)",
    },
    foreground: "#fff4f7",
    muted: "#a69aa3",
    colors: ["#ff6aa2", "#ffb36a", "#ffe08a", "#8be0ff", "#c4a1ff"],
    grid: "rgb(255 255 255 / 0.07)",
    fonts: { title: CAL_SANS, body: CAL_SANS, axis: CAL_SANS },
    fill: "gradient",
    curve: "monotone",
    strokeWidth: 2.5,
    crosshair: "solid",
    swatch: ["#ff8a7a", "#141015", "#ff6aa2"],
  },
];

export const DEFAULT_SNAP_THEME_ID = "bklit";

export function getSnapTheme(id: string | null | undefined): SnapTheme {
  return (
    SNAP_THEMES.find((theme) => theme.id === id) ??
    (SNAP_THEMES[0] as SnapTheme)
  );
}

/** Grid state when the user hasn't toggled it (see `SnapTheme.defaultGrid`). */
export function snapThemeDefaultGrid(theme: SnapTheme): boolean {
  return theme.defaultGrid ?? !theme.plotPattern;
}

/** Chart CSS variables a theme sets on the card (Bklit charts read these). */
export function snapThemeChartVars(theme: SnapTheme): CSSProperties {
  const vars: Record<string, string> = {
    "--chart-grid": theme.grid,
    "--chart-label": theme.muted,
    "--chart-foreground": theme.foreground,
    "--chart-foreground-muted": theme.muted,
    "--chart-background": theme.surface.background,
    "--chart-line-primary": theme.colors[0] ?? theme.foreground,
    "--chart-crosshair": theme.muted,
    "--chart-indicator-color": theme.foreground,
  };
  theme.colors.forEach((color, i) => {
    vars[`--chart-${i + 1}`] = color;
  });
  return vars as CSSProperties;
}

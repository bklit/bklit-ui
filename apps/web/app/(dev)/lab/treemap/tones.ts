/** Cell colours, built from the chart tokens so every theme works. */
import type { PatternPresetKey } from "@bklitui/ui/charts";
import type { ColorMode } from "./lab-config";
import { at } from "./layout/geometry";
import { type Hierarchy, pathTo, type TreemapNode } from "./layout/hierarchy";

/** Keeps near-black and near-white tokens from shouting over the others. */
const temper = (token: string) =>
  `oklch(from ${token} clamp(0.34, l, 0.76 + c) c h)`;

const TOKENS = [1, 2, 3, 4, 5].map((n) => temper(`var(--chart-${n})`));

/** Share of the chart colour in a full-strength cell. */
const STRENGTH = 0.86;

/** Past five groups, blends of neighbouring tokens instead of repeats. */
function groupColor(position: number): string {
  const first = at(TOKENS, position % TOKENS.length);
  if (position < TOKENS.length) {
    return first;
  }
  const second = at(TOKENS, (position + 2) % TOKENS.length);
  return `color-mix(in oklab, ${first} 55%, ${second})`;
}

export const GROUP_PATTERNS: readonly PatternPresetKey[] = [
  "diagonal-up",
  "dots",
  "horizontal-dashed",
  "diagonal-dots-down",
  "vertical",
  "grid-dotted",
  "circles-dense",
  "diagonal-down",
];

export interface Tone {
  /** The colour a solid cell is filled with. */
  tone: string;
  /** Position of the top-level group, for patterns. */
  group: number;
}

const soften = (color: string, strength: number) =>
  `color-mix(in oklab, ${color} ${Math.round(strength * 1000) / 10}%, var(--background))`;

export function groupTone(position: number, mode: ColorMode): string {
  if (mode === "mono") {
    return soften("var(--foreground)", Math.max(0.12, 0.42 - position * 0.06));
  }
  return soften(
    mode === "value" ? at(TOKENS, 0) : groupColor(position),
    STRENGTH
  );
}

/** Tone of every node; `shade` sets how far smaller siblings fade back. */
export function nodeTones(
  hierarchy: Hierarchy,
  mode: ColorMode,
  shade: number
): Tone[] {
  const root = at(hierarchy.nodes, 0);
  const flat = root.height <= 1;
  const largestLeaf = Math.max(
    ...hierarchy.nodes.filter((n) => n.height === 0).map((n) => n.value)
  );
  const tone = (node: TreemapNode): Tone => {
    const path = pathTo(hierarchy, node);
    const top = path.length > 1 ? root.children.indexOf(at(path, 1)) : 0;
    const group = flat ? 0 : top;
    const own = node.fill ?? node.color;
    if (own) {
      return { tone: own, group };
    }
    if (mode === "value") {
      const share = Math.sqrt(node.value / largestLeaf);
      return {
        tone: soften(at(TOKENS, 0), 0.9 - (1 - Math.min(1, share)) * 0.76),
        group,
      };
    }
    const siblings = hierarchy.nodes[node.parent]?.children ?? [];
    const rank =
      siblings.length > 1 && (flat || node.depth > 1)
        ? siblings.indexOf(node.index) / (siblings.length - 1)
        : 0;
    if (mode === "mono") {
      const strength = Math.max(0.12, 0.42 - group * 0.06);
      return {
        tone: soften("var(--foreground)", strength * (1 - rank * shade * 0.7)),
        group,
      };
    }
    return {
      tone: soften(groupColor(group), STRENGTH * (1 - rank * shade)),
      group,
    };
  };
  return hierarchy.nodes.map(tone);
}

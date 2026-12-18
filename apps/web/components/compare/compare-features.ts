import {
  type CompareMatrixCell,
  type CompareMatrixColumnId,
  type CompareSupport,
  compareMatrix,
  compareMatrixColumns,
} from "@/lib/compare-matrix";

/**
 * The `/compare` Ledger's view of `lib/compare-matrix.ts`: which rows are
 * scored, their short labels, coverage scores and footnote numbering.
 * Server-safe (no hooks).
 */

/** The 8 yes / partly / no features. TypeScript is "yes" everywhere, so it isn't scored. */
export const SCORED_FEATURES = [
  "motion",
  "react-native",
  "css-theming",
  "dark-mode",
  "agents",
  "visual-editor",
  "license",
  "framework-agnostic",
] as const;

export type ScoredFeature = (typeof SCORED_FEATURES)[number];

export const FEATURE_LABEL: Record<ScoredFeature, string> = {
  motion: "Motion by default",
  "react-native": "React Native",
  "css-theming": "Tailwind / CSS vars",
  "dark-mode": "Dark mode",
  agents: "Agent skills / llms.txt",
  "visual-editor": "Visual editor",
  license: "Free commercial use",
  "framework-agnostic": "Any framework",
};

const SUPPORT_VALUE: Record<CompareSupport, number> = {
  yes: 1,
  partial: 0.5,
  no: 0,
};

export function matrixCell(
  rowId: string,
  column: CompareMatrixColumnId
): CompareMatrixCell {
  const row = compareMatrix.find((r) => r.id === rowId);
  if (!row) {
    throw new Error(`No compare matrix row "${rowId}"`);
  }
  return row.cells[column];
}

/** Coverage of the scored features: yes = 1, partly = ½. */
export function featureScore(column: CompareMatrixColumnId): number {
  return SCORED_FEATURES.reduce((sum, id) => {
    const support = matrixCell(id, column).support;
    return sum + (support ? SUPPORT_VALUE[support] : 0);
  }, 0);
}

/** 6.5 → "6½". */
export function formatScore(value: number): string {
  return Number.isInteger(value) ? String(value) : `${Math.floor(value)}½`;
}

/** Bklit first, then by coverage; ties keep the site's usual order. */
export const rankedColumns = [...compareMatrixColumns].sort((a, b) => {
  if (a.id === "bklit") {
    return -1;
  }
  if (b.id === "bklit") {
    return 1;
  }
  return featureScore(b.id) - featureScore(a.id);
});

/**
 * One value per scored feature for sparklines and the radar. `no` keeps a
 * small stub so an empty feature still reads as a slot.
 */
export function featureProfile(
  column: CompareMatrixColumnId,
  scale: Record<CompareSupport, number>
): { feature: ScoredFeature; label: string; value: number }[] {
  return SCORED_FEATURES.map((feature) => {
    const support = matrixCell(feature, column).support ?? "no";
    return { feature, label: FEATURE_LABEL[feature], value: scale[support] };
  });
}

/** Normalized radii for the two outlines in the head-to-head header. */
export function comparisonProfiles(column: CompareMatrixColumnId) {
  const radii = (id: CompareMatrixColumnId) =>
    featureProfile(id, { yes: 1, partial: 0.55, no: 0.08 }).map(
      ({ value }) => value
    );
  return { bklit: radii("bklit"), other: radii(column) };
}

/** Footnotes in the order the table shows them, row by row. */
export function numberedNotes(
  rowIds: readonly string[],
  columnIds: readonly CompareMatrixColumnId[]
): string[] {
  const seen: string[] = [];
  for (const columnId of columnIds) {
    for (const rowId of rowIds) {
      const note = matrixCell(rowId, columnId).note;
      if (note && !seen.includes(note)) {
        seen.push(note);
      }
    }
  }
  return seen;
}

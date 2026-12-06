/**
 * Normalizes `GanttChart` data (plain objects + `*Key` props) into rows of
 * dated segments. Rows with `segments` keep them; otherwise `start`/`end`
 * become one segment.
 */

import { toValidDate } from "../date-ranges";

export type GanttDependencyType = "FS" | "SS" | "FF" | "SF";

export interface GanttDependency {
  /** Predecessor row id. */
  id: string;
  /** Default "FS" (finish → start). */
  type?: GanttDependencyType;
  /** Days. */
  lag?: number;
}

export interface GanttSegmentInput {
  start: unknown;
  end?: unknown;
  kind?: string;
  /** 0–1 done. Overrides the row's `progress` for this segment. */
  progress?: number;
}

export interface GanttKeys {
  idKey?: string;
  nameKey?: string;
  startKey?: string;
  endKey?: string;
  segmentsKey?: string;
  progressKey?: string;
  dependenciesKey?: string;
  groupKey?: string;
}

export interface GanttSegment {
  start: Date;
  /** `null` = open-ended (runs past the view). */
  end: Date | null;
  kind?: string;
  /** 0–1, clamped. */
  progress?: number;
}

export interface GanttRow<T = Record<string, unknown>> {
  id: string;
  name: string;
  segments: GanttSegment[];
  /** 0–1, clamped. */
  progress?: number;
  dependencies: Required<GanttDependency>[];
  group?: string;
  datum: T;
}

const DEFAULT_KEYS: Required<GanttKeys> = {
  idKey: "id",
  nameKey: "name",
  startKey: "start",
  endKey: "end",
  segmentsKey: "segments",
  progressKey: "progress",
  dependenciesKey: "dependencies",
  groupKey: "group",
};

function toProgress(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.min(1, Math.max(0, value))
    : undefined;
}

function toSegment(
  start: unknown,
  end: unknown,
  kind?: string,
  progress?: unknown
): GanttSegment | null {
  const s = toValidDate(start);
  if (!s) {
    return null;
  }
  const e = end === null || end === undefined ? null : toValidDate(end);
  if (e && e < s) {
    return null;
  }
  const p = toProgress(progress);
  return p === undefined
    ? { start: s, end: e, kind }
    : { start: s, end: e, kind, progress: p };
}

function toDependencies(value: unknown): Required<GanttDependency>[] {
  if (!Array.isArray(value)) {
    return [];
  }
  const out: Required<GanttDependency>[] = [];
  for (const dep of value) {
    if (typeof dep === "string") {
      out.push({ id: dep, type: "FS", lag: 0 });
    } else if (dep && typeof dep === "object" && "id" in dep) {
      const d = dep as GanttDependency;
      out.push({ id: String(d.id), type: d.type ?? "FS", lag: d.lag ?? 0 });
    }
  }
  return out;
}

/**
 * Rows in input order. Invalid segments (no valid start, or end before start)
 * are dropped; a row with no valid segment keeps an empty `segments` array so
 * its label still renders.
 */
export function normalizeGanttRows<T extends Record<string, unknown>>(
  data: readonly T[],
  keys: GanttKeys = {}
): GanttRow<T>[] {
  // Skip `undefined` overrides (e.g. unset `*Key` props spread through).
  const k = { ...DEFAULT_KEYS };
  for (const [name, value] of Object.entries(keys) as [
    keyof GanttKeys,
    string | undefined,
  ][]) {
    if (value !== undefined) {
      k[name] = value;
    }
  }
  return data.map((datum, index) => {
    const raw = datum[k.segmentsKey];
    const segments: GanttSegment[] = [];
    if (Array.isArray(raw)) {
      for (const seg of raw as GanttSegmentInput[]) {
        const s = seg && toSegment(seg.start, seg.end, seg.kind, seg.progress);
        if (s) {
          segments.push(s);
        }
      }
      segments.sort((a, b) => a.start.getTime() - b.start.getTime());
    } else {
      const s = toSegment(datum[k.startKey], datum[k.endKey]);
      if (s) {
        segments.push(s);
      }
    }

    const progressRaw = datum[k.progressKey];
    const group = datum[k.groupKey];
    return {
      id: String(datum[k.idKey] ?? index),
      name: String(datum[k.nameKey] ?? ""),
      segments,
      progress: toProgress(progressRaw),
      dependencies: toDependencies(datum[k.dependenciesKey]),
      group: group === undefined || group === null ? undefined : String(group),
      datum,
    };
  });
}

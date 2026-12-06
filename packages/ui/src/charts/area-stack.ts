/**
 * Stacked-area layout for `AreaChart stacked`. Each stacked series gets two
 * hidden keys on every row — its lower edge (`base`) and its upper edge
 * (`top`) — so areas, markers, tooltip dots and the y-domain read pixel
 * positions from plain data keys while `dataKey` keeps the raw value for
 * tooltips and labels.
 *
 * Positive values stack up from zero and negative values stack down from zero
 * (diverging, like stacked bars). Missing values count as 0. With
 * `stackOffset="expand"` each row is normalised so the stack spans 0–1 (the
 * Recharts percent area chart).
 */

import { normalizeYAxisId } from "./y-axis-scales";

export type AreaStackOffset = "none" | "expand";

export interface AreaStackSeries {
  dataKey: string;
  /** Series on different y-axes stack separately. */
  yAxisId?: string | number;
}

export interface AreaStackKeys {
  /** Hidden key holding the series' upper edge. */
  top: string;
  /** Hidden key holding the series' lower edge. */
  base: string;
}

const STACK_KEY_PREFIX = "__bklitStack";

export function areaStackKeys(dataKey: string): AreaStackKeys {
  return {
    top: `${STACK_KEY_PREFIX}Top:${dataKey}`,
    base: `${STACK_KEY_PREFIX}Base:${dataKey}`,
  };
}

function finiteOrZero(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) ? value : 0;
}

/** Writes one axis group's stack edges for `row` into `next`. */
function stackRow(
  row: Record<string, unknown>,
  next: Record<string, unknown>,
  group: AreaStackSeries[],
  offset: AreaStackOffset
) {
  let scale = 1;
  if (offset === "expand") {
    let total = 0;
    for (const { dataKey } of group) {
      total += Math.abs(finiteOrZero(row[dataKey]));
    }
    scale = total > 0 ? 1 / total : 0;
  }
  let positive = 0;
  let negative = 0;
  for (const { dataKey } of group) {
    const value = finiteOrZero(row[dataKey]) * scale;
    const keys = areaStackKeys(dataKey);
    if (value < 0) {
      next[keys.base] = negative;
      negative += value;
      next[keys.top] = negative;
    } else {
      next[keys.base] = positive;
      positive += value;
      next[keys.top] = positive;
    }
  }
}

/**
 * Rows with `base` / `top` keys added for every series. Series stack in the
 * order given (first = bottom), grouped by `yAxisId`.
 */
export function stackAreaData(
  data: Record<string, unknown>[],
  series: AreaStackSeries[],
  offset: AreaStackOffset = "none"
): Record<string, unknown>[] {
  if (series.length === 0) {
    return data;
  }
  const groups = new Map<string, AreaStackSeries[]>();
  for (const item of series) {
    const axis = normalizeYAxisId(item.yAxisId);
    groups.set(axis, [...(groups.get(axis) ?? []), item]);
  }

  return data.map((row) => {
    const next: Record<string, unknown> = { ...row };
    for (const group of groups.values()) {
      stackRow(row, next, group, offset);
    }
    return next;
  });
}

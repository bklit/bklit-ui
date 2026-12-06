/**
 * Gantt zoom presets ("scales") and their time-axis tiers.
 *
 * A scale is a zoom preset: how many days fit in the plot and which earlier
 * period the Today control reveals. Tick tiers (month / week / day) are not
 * tied to a scale: each fades in by how many pixels one of its units gets, so
 * switching scale reads as a semantic zoom instead of a label swap.
 */

export type GanttScaleName = "week" | "month";
export type GanttTier = "month" | "week" | "day";
export type GanttRevealUnit = "week" | "month";

export interface GanttScaleConfig {
  /** Days visible from today when nothing is revealed. */
  spanDays: number;
  /** Period the Today control reveals before today. */
  reveal: GanttRevealUnit;
}

export const GANTT_SCALES: Record<GanttScaleName, GanttScaleConfig> = {
  week: { spanDays: 14, reveal: "week" },
  month: { spanDays: 28, reveal: "month" },
};

export const GANTT_SCALE_NAMES = Object.keys(GANTT_SCALES) as GanttScaleName[];

export interface GanttViewport {
  start: Date;
  end: Date;
}

/** Local midnight, so day offsets stay whole across DST changes. */
export function ganttStartOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

export function ganttAddDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

/** Whole local days from `from` to `to` (DST-safe). */
export function ganttDayOffset(from: Date, to: Date): number {
  const a = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const b = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((b - a) / 86_400_000);
}

/**
 * First day the reveal shows: the previous week (7 days back) or the first
 * of the previous month.
 */
export function ganttRevealStart(unit: GanttRevealUnit, today: Date): Date {
  const day = ganttStartOfDay(today);
  if (unit === "week") {
    return ganttAddDays(day, -7);
  }
  return new Date(day.getFullYear(), day.getMonth() - 1, 1);
}

/**
 * Visible range for a scale. Collapsed: today pinned to the left edge.
 * Revealed: the scale's reveal period is added on the left and the right edge
 * stays put, so revealing never hides the future.
 */
export function ganttScaleViewport(
  scale: GanttScaleConfig,
  today: Date,
  revealed: boolean
): GanttViewport {
  const day = ganttStartOfDay(today);
  return {
    start: revealed ? ganttRevealStart(scale.reveal, day) : day,
    end: ganttAddDays(day, scale.spanDays),
  };
}

/* ---------------------------------------------------------------------- */
/* Tiers                                                                   */
/* ---------------------------------------------------------------------- */

/** Nominal unit length in days (month is an average; good enough for density). */
export const GANTT_TIER_DAYS: Record<GanttTier, number> = {
  day: 1,
  week: 7,
  month: 30,
};

/** A tier's labels are hidden below this many px per unit. */
export const GANTT_TIER_MIN_PX: Record<GanttTier, number> = {
  day: 40,
  week: 56,
  month: 40,
};

/** Labels fade over [min, min × this]. */
export const GANTT_TIER_FADE = 1.25;

/** Label opacity for a tier at the current zoom (0–1, linear ramp). */
export function ganttTierOpacity(tier: GanttTier, pxPerDay: number): number {
  const unitPx = pxPerDay * GANTT_TIER_DAYS[tier];
  const min = GANTT_TIER_MIN_PX[tier];
  const t = (unitPx - min) / (min * GANTT_TIER_FADE - min);
  return Math.min(1, Math.max(0, t));
}

/**
 * Tick dates for a tier within [start, end] (both inclusive, local days).
 * Weeks start on `weekStartsOn` (0 = Sunday … 6; default Monday).
 */
export function ganttTierTicks(
  tier: GanttTier,
  start: Date,
  end: Date,
  weekStartsOn = 1
): Date[] {
  const out: Date[] = [];
  const last = ganttStartOfDay(end).getTime();
  let d = ganttStartOfDay(start);

  if (tier === "month") {
    if (d.getDate() !== 1) {
      d = new Date(d.getFullYear(), d.getMonth() + 1, 1);
    }
    while (d.getTime() <= last) {
      out.push(d);
      d = new Date(d.getFullYear(), d.getMonth() + 1, 1);
    }
    return out;
  }

  if (tier === "week") {
    d = ganttAddDays(d, (weekStartsOn - d.getDay() + 7) % 7);
  }
  const step = tier === "week" ? 7 : 1;
  while (d.getTime() <= last) {
    out.push(d);
    d = ganttAddDays(d, step);
  }
  return out;
}

import type { HeatmapColumn } from "@bklitui/native/charts";

/**
 * Heatmap demo data: GitHub-style contribution weeks (Sunday-first rows) and
 * an hour-by-weekday grid. Seeded so "Shuffle" changes every cell.
 */

function noise(seed: number) {
  let s = seed * 9301 + 49_297;
  return () => {
    s = (s * 16_807) % 2_147_483_647;
    return s / 2_147_483_647;
  };
}

/** `weeks` columns ending the week of Sun 27 Dec 2026. */
export function contributionData(weeks: number, seed: number): HeatmapColumn[] {
  const rand = noise(seed + 31);
  const lastSunday = new Date(2026, 11, 27);
  const start = new Date(lastSunday);
  start.setDate(start.getDate() - (weeks - 1) * 7);
  return Array.from({ length: weeks }, (_, w) => ({
    bin: w,
    bins: Array.from({ length: 7 }, (_, day) => {
      const date = new Date(start);
      date.setDate(start.getDate() + w * 7 + day);
      const weekend = day === 0 || day === 6;
      // Busier mid-year sprints, quiet weekends, some empty days.
      const season = 0.6 + 0.4 * Math.sin((w / weeks) * Math.PI * 2.2);
      const r = rand();
      const count =
        r < (weekend ? 0.55 : 0.18)
          ? 0
          : Math.round(rand() * (weekend ? 2 : 6) * season + (weekend ? 0 : 1));
      return { bin: day, count, date };
    }),
  }));
}

/** 24 hour columns × 7 weekday rows (Mon-first), visits per hour. */
export function hourlyData(seed: number): HeatmapColumn[] {
  const rand = noise(seed + 47);
  const monday = new Date(2026, 0, 5);
  return Array.from({ length: 24 }, (_, hour) => ({
    bin: hour,
    bins: Array.from({ length: 7 }, (_, day) => {
      const date = new Date(monday);
      date.setDate(monday.getDate() + day);
      date.setHours(hour);
      const weekend = day >= 5;
      const work = hour >= 9 && hour <= 18 ? 1 : 0.25;
      const evening = hour >= 19 && hour <= 23 ? 0.7 : 0;
      const base = weekend ? 0.35 + evening : work + evening * 0.4;
      return {
        bin: day,
        count: Math.round(base * 60 * (0.6 + rand() * 0.8)),
        date,
      };
    }),
  }));
}

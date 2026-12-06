import { dailyData, type Row, revenueData } from "./data";

/** Daily signups (bars) with a 7-day rolling average (line). */
export function signupsData(days: number, seed: number): Row[] {
  const rows = dailyData(days, seed).map((d) => ({
    ...d,
    signups: Math.round((d.visitors as number) * 0.18),
  }));
  return rows.map((d, i) => {
    const window = rows.slice(Math.max(0, i - 6), i + 1);
    const avg =
      window.reduce((sum, r) => sum + (r.signups as number), 0) / window.length;
    return { ...d, average: Math.round(avg) };
  });
}

/** Revenue / costs areas with net profit as bars. */
export function profitData(days: number, seed: number): Row[] {
  return revenueData(days, seed).map((d) => ({
    ...d,
    profit: (d.revenue as number) - (d.costs as number),
  }));
}

/** New vs returning visitors stacked, with the total as a line. */
export function returningData(days: number, seed: number): Row[] {
  return dailyData(days, seed).map((d, i) => {
    const total = d.visitors as number;
    const share = 0.55 + 0.1 * Math.sin(i / 4);
    const returning = Math.round(total * share);
    return { ...d, returning, fresh: total - returning, total };
  });
}

/**
 * Scatter demo data: daily rows from Mon 5 Jan 2026 with a seed for
 * "Shuffle", like `data.ts`.
 */

type Row = Record<string, unknown> & { date: Date };

const day = (i: number) => new Date(2026, 0, 5 + i);

function noise(seed: number) {
  let s = seed * 9301 + 49_297;
  return () => {
    s = (s * 16_807) % 2_147_483_647;
    return s / 2_147_483_647 - 0.5;
  };
}

/** Two noisy cohorts: response time (ms) for web and app. */
export function latencyData(days: number, seed: number): Row[] {
  const rand = noise(seed + 23);
  return Array.from({ length: days }, (_, i) => ({
    date: day(i),
    web: Math.round(220 + 40 * Math.sin(i / 3) + rand() * 120 + i * 2),
    app: Math.round(150 + 30 * Math.cos(i / 4) + rand() * 90),
  }));
}

/** Daily change in %, scattered around zero, for the y-gradient example. */
export function changeData(days: number, seed: number): Row[] {
  const rand = noise(seed + 29);
  return Array.from({ length: days }, (_, i) => ({
    date: day(i),
    change: Math.round((Math.sin(i / 2.7) * 3.2 + rand() * 4) * 10) / 10,
  }));
}

/**
 * Strip plot (web jitter demo): pull-request sizes per month, many rows per
 * month, each row from one source (`fastlane` or `human`).
 */
export function prSizeData(seed: number): Row[] {
  const rand = noise(seed + 31);
  const rows: Row[] = [];
  for (let m = 0; m < 6; m++) {
    const date = new Date(2026, m, 1);
    for (let k = 0; k < 14; k++) {
      const human = k % 3 !== 0;
      const base = human ? 260 + m * 30 : 520 - m * 25;
      const loc = Math.max(
        12,
        Math.round(base + rand() * (human ? 420 : 560) + rand() * 160)
      );
      rows.push(human ? { date, human: loc } : { date, fastlane: loc });
    }
  }
  return rows;
}

/** 1–5 ratings per weekday: heavy overlap, so jitter both axes. */
export function ratingData(seed: number): Row[] {
  const rand = noise(seed + 37);
  const rows: Row[] = [];
  for (let d = 0; d < 5; d++) {
    const date = day(d);
    for (let k = 0; k < 16; k++) {
      const score = Math.min(
        5,
        Math.max(1, Math.round(3.4 + d * 0.15 + rand() * 3.6))
      );
      rows.push({ date, score });
    }
  }
  return rows;
}

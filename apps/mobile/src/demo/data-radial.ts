/**
 * Radial demo data: one row per bin, seeded so "Shuffle" morphs every bar,
 * line and area.
 */

function noise(seed: number) {
  let s = seed * 9301 + 49_297;
  return () => {
    s = (s * 16_807) % 2_147_483_647;
    return s / 2_147_483_647 - 0.5;
  };
}

const pad = (n: number) => String(n).padStart(2, "0");

/** 24 hourly bins: commits and reviews with a working-day rhythm. */
export function hourlyActivity(seed: number): Record<string, unknown>[] {
  const rand = noise(seed + 31);
  const jitter = seed === 0 ? 0.4 : 1;
  return Array.from({ length: 24 }, (_, h) => {
    const day = Math.max(0, Math.sin(((h - 7) / 12) * Math.PI));
    return {
      time: pad(h),
      commits: Math.max(0, Math.round(2 + day * 18 + rand() * 6 * jitter)),
      reviews: Math.max(0, Math.round(1 + day * 9 + rand() * 4 * jitter)),
    };
  });
}

/** Today vs yesterday, 24 hourly bins (for lines / areas). */
export function hourlyVisitors(seed: number): Record<string, unknown>[] {
  const rand = noise(seed + 37);
  return Array.from({ length: 24 }, (_, h) => {
    const wave = 0.5 + 0.5 * Math.sin(((h - 9) / 24) * 2 * Math.PI);
    return {
      time: pad(h),
      today: Math.round(120 + wave * 380 + rand() * 90),
      yesterday: Math.round(140 + wave * 330 + rand() * 70),
    };
  });
}

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** Twelve monthly categories. */
export function monthlyRevenue(seed: number): Record<string, unknown>[] {
  const rand = noise(seed + 41);
  return MONTHS.map((month, i) => ({
    month,
    revenue: Math.round(
      24 + 10 * Math.sin((i / 12) * 2 * Math.PI - 1) + rand() * 10
    ),
  }));
}

/** Five categories for a semicircle. */
export function channelData(seed: number): Record<string, unknown>[] {
  const rand = noise(seed + 43);
  return ["Search", "Social", "Email", "Direct", "Ads"].map((channel, i) => ({
    channel,
    visits: Math.round(40 + ([30, 12, 20, 26, 8][i] ?? 0) + rand() * 18),
  }));
}

// ─── Pull requests per 15 minutes (web dot-bar recipe) ───────────────────

/** One 15-minute bin: today's counts (null after "now") plus yesterday. */
export interface PullRequestBin extends Record<string, unknown> {
  time: string;
  merged: number | null;
  ready: number | null;
  draft: number | null;
  /** Yesterday, same bin: all PRs (ghost dots) and merged PRs. */
  yesterday: number;
  yesterdayMerged: number;
}

export const PULL_REQUEST_BIN_COUNT = 96;
/** Bin of the odd draft burst (02:00–02:15), labelled "02:14". */
export const PULL_REQUEST_SPIKE_INDEX = 8;

type Profile = [hour: number, rows: number][];

/** Stack height (in dot rows) through the day — web `todayProfile`. */
const todayProfile: Profile = [
  [0, 1],
  [4.25, 1],
  [5, 1.6],
  [6, 2.6],
  [7, 4.5],
  [8, 6.8],
  [9, 8.6],
  [10, 10.4],
  [10.5, 13.6],
  [11, 14],
  [11.5, 12.2],
  [12.25, 9.6],
  [13, 10.4],
  [13.75, 13.4],
  [14.25, 14.2],
  [15.25, 14],
  [15.75, 12],
  [16.25, 10.2],
  [16.75, 13],
  [17.25, 10.6],
  [18, 8.6],
  [19, 9.8],
  [20, 11.4],
  [21, 11.8],
  [22, 9],
  [23, 5.8],
  [24, 1.3],
];

const yesterdayProfile: Profile = [
  [0, 1.2],
  [5, 1.4],
  [6, 2.8],
  [8, 7],
  [10, 10.6],
  [11.25, 13.4],
  [12, 11],
  [12.75, 10],
  [14, 12.4],
  [15, 13.6],
  [16, 11.4],
  [17, 9.8],
  [18, 8.6],
  [19, 9.6],
  [20, 11.8],
  [21, 12],
  [22, 9.4],
  [23, 6.2],
  [24, 1.4],
];

/** Odd burst of draft PRs, 01:15–03:30, peaking around 02:14. */
const draftSpike: Record<number, number> = {
  5: 90,
  6: 260,
  7: 520,
  8: 720,
  9: 660,
  10: 540,
  11: 380,
  12: 220,
  13: 110,
  14: 40,
};

function interpolate(profile: Profile, hour: number): number {
  for (let i = 1; i < profile.length; i++) {
    const [h0, v0] = profile[i - 1] as [number, number];
    const [h1, v1] = profile[i] as [number, number];
    if (hour <= h1) {
      return v0 + ((v1 - v0) * (hour - h0)) / (h1 - h0);
    }
  }
  return profile.at(-1)?.[1] ?? 0;
}

/** Rows → PRs for a radial scale (14 rows ≈ 1,000 PRs per bin). */
function rowsToCount(rows: number): number {
  return (1000 * (27 * rows + rows * rows)) / 574;
}

/** Park–Miller PRNG (web). */
function parkMiller(seed: number) {
  let state = seed % 2_147_483_647 || 1;
  return () => {
    state = (state * 16_807) % 2_147_483_647;
    return (state - 1) / 2_147_483_646;
  };
}

/** "HH:MM" at the start of bin `index` (bin 96 is "24:00"). */
export function pullRequestBinTime(index: number): string {
  const minutes = index * 15;
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

/** The 15-minute bin holding the device's current local time. */
export function currentPullRequestBin(now = new Date()): number {
  return Math.min(
    PULL_REQUEST_BIN_COUNT - 1,
    Math.floor((now.getHours() * 60 + now.getMinutes()) / 15)
  );
}

/**
 * One day of bins up to `nowIndex`; later bins only carry yesterday's
 * values (ghost dots). `seed` varies the noise ("Shuffle").
 */
export function pullRequestDay(
  nowIndex: number,
  seed: number
): PullRequestBin[] {
  const rand = parkMiller(2598 + seed * 7919);
  return Array.from({ length: PULL_REQUEST_BIN_COUNT }, (_, i) => {
    const hour = (i + 0.5) / 4;
    const time = pullRequestBinTime(i);
    const yesterdayRows = Math.max(
      0.6,
      interpolate(yesterdayProfile, hour) + (rand() - 0.5) * 1.4
    );
    const yesterday = Math.round(rowsToCount(yesterdayRows));
    const yesterdayMerged = Math.round(yesterday * (0.952 + rand() * 0.02));
    const rows = Math.max(
      0.6,
      interpolate(todayProfile, hour) + (rand() - 0.5) * 1.5
    );
    const total = Math.round(rowsToCount(rows));
    const readyRoll = rand();
    const readyShare = 0.05 + rand() * 0.04;
    const ready =
      rows > 2 && readyRoll < 0.5 ? Math.round(total * readyShare) : 0;
    const draft = draftSpike[i] ?? 0;
    if (i > nowIndex) {
      return {
        time,
        merged: null,
        ready: null,
        draft: null,
        yesterday,
        yesterdayMerged,
      };
    }
    return {
      time,
      merged: total - ready,
      ready,
      draft,
      yesterday,
      yesterdayMerged,
    };
  });
}

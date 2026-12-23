import {
  type ChangelogPost,
  clamp,
  dateOfDay,
  dayOf,
  mix,
} from "./changelog-scene";

type Dated = Pick<ChangelogPost, "date">;

const monthFormat = new Intl.DateTimeFormat("en-US", {
  month: "short",
  timeZone: "UTC",
});
export const monthOf = (date: string) => monthFormat.format(new Date(date));

/** Quiet stretches longer than this are folded into a `//` break. */
const LONG_GAP = 21;
/** Days a break takes on the ruler: three each side, and the mark. */
const BREAK_SPAN = 11;

export interface ChangelogAxis {
  /** Day → position, for every day that gets a tick. */
  at: Map<number, number>;
  breaks: number[];
  span: number;
  months: number[];
}

/** One tick per day, oldest first, with long quiet stretches folded away. */
export function buildAxis(posts: Dated[]): ChangelogAxis {
  const days = [...new Set(posts.map((post) => dayOf(post.date)))].sort(
    (a, b) => a - b
  );
  const at = new Map<number, number>();
  const breaks: number[] = [];
  let u = 0;
  let previous = days[0] ?? 0;
  for (const day of days) {
    const gap = day - previous;
    if (gap > LONG_GAP) {
      for (let k = 0; k <= 3; k++) {
        at.set(previous + k, u + k);
        at.set(day - k, u + BREAK_SPAN - k);
      }
      breaks.push(u + BREAK_SPAN / 2);
      u += BREAK_SPAN;
    } else {
      for (let k = 0; k <= gap; k++) {
        at.set(previous + k, u + k);
      }
      u += gap;
    }
    previous = day;
  }
  // A month is labelled at its first day, or its first post when that day is
  // inside a break.
  const months: number[] = [];
  let month = "";
  for (const day of days) {
    const date = dateOfDay(day);
    const label = monthFormat.format(date);
    if (label !== month) {
      month = label;
      const first = day - date.getUTCDate() + 1;
      months.push(at.get(first) ?? at.get(day) ?? 0);
    }
  }
  return { at, breaks, span: Math.max(1, u), months };
}

export interface ChangelogCurve {
  /** Post index, oldest first and fractional, → 0–1 along the axis. */
  along: (t: number) => number;
  /** 0–1 along the axis → fractional post index. */
  inverse: (x: number) => number;
  /** Posts a week around that post. */
  height: (t: number) => number;
  top: number;
}

const SAMPLES = 24;
const PACE_DAYS = 3.2;
const NORMAL = PACE_DAYS * Math.sqrt(2 * Math.PI);

/** Moving average: rounds the corners where several posts share a day. */
function soften(values: number[]) {
  const reach = 14;
  return values.map((_, index) => {
    let sum = 0;
    for (let j = -reach; j <= reach; j++) {
      sum += values[clamp(index + j, 0, values.length - 1)] ?? 0;
    }
    return sum / (2 * reach + 1);
  });
}

/** Release pace as a line: busy weeks read as hills. */
export function buildCurve(posts: Dated[]): ChangelogCurve {
  const n = posts.length;
  const days = posts.map((post) => dayOf(post.date)).reverse();
  const day = (index: number) => days[clamp(index, 0, n - 1)] ?? 0;
  // Steps are wider after a longer wait.
  const steps = [0];
  for (let i = 1; i < n; i++) {
    const wait = Math.sqrt(day(i) - day(i - 1));
    steps.push((steps[i - 1] ?? 0) + 1 + Math.min(4, 0.75 * wait));
  }
  const span = steps.at(-1) || 1;
  const step = (index: number) => (steps[clamp(index, 0, n - 1)] ?? 0) / span;
  const pace = (at: number) =>
    days.reduce(
      (sum, post) => sum + Math.exp(-(((at - post) / PACE_DAYS) ** 2) / 2),
      0
    ) *
    (7 / NORMAL);
  const table = soften(
    soften(
      Array.from({ length: Math.max(1, (n - 1) * SAMPLES + 1) }, (_, k) => {
        const i = Math.floor(k / SAMPLES);
        return pace(mix(day(i), day(i + 1), k / SAMPLES - i));
      })
    )
  );
  const sample = (index: number) =>
    table[clamp(index, 0, table.length - 1)] ?? 0;

  return {
    top: Math.max(...table),
    along: (t) => {
      const i = clamp(Math.floor(t), 0, n - 1);
      return mix(step(i), step(i + 1), t - i);
    },
    inverse: (x) => {
      let i = 0;
      while (i < n - 2 && step(i + 1) < x) {
        i++;
      }
      const width = step(i + 1) - step(i);
      return width ? i + clamp((x - step(i)) / width) : i;
    },
    height: (t) => {
      const k = clamp(t, 0, n - 1) * SAMPLES;
      const i = Math.floor(k);
      return mix(sample(i), sample(i + 1), k - i);
    },
  };
}

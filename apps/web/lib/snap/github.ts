import type { SnapDataset } from "@/lib/snap/dataset";

export const SNAP_GITHUB_METRICS = [
  "stars",
  "commits",
  "prs",
  "contributors",
] as const;
export type SnapGithubMetric = (typeof SNAP_GITHUB_METRICS)[number];

export const SNAP_GITHUB_METRIC_LABEL: Record<SnapGithubMetric, string> = {
  stars: "Stars",
  commits: "Commits",
  prs: "Pull requests",
  contributors: "Contributors",
};

export interface SnapGithubImport {
  dataset: SnapDataset;
  title: string;
  sub: string;
  note: string;
}

const NAME = "[A-Za-z0-9_.-]+";
const REPO_PATTERN = new RegExp(
  `^(?:(?:https?://)?(?:www\\.)?github\\.com/)?(${NAME})/(${NAME}?)(?:\\.git)?(?:[/?#].*)?$`
);
const GIT_SUFFIX = /\.git$/;

/** "owner/repo" from a repo URL, a clone URL or "owner/repo". */
export function parseGithubRepo(input: string): string | null {
  const match = REPO_PATTERN.exec(input.trim());
  const owner = match?.[1];
  const repo = match?.[2]?.replace(GIT_SUFFIX, "");
  if (!(owner && repo) || owner === "." || repo === ".") {
    return null;
  }
  return `${owner}/${repo}`;
}

// ── Server side ─────────────────────────────────────────────────────────

const API = "https://api.github.com";
/** Pages sampled for stars / PRs: enough for a smooth curve, light on rate limit. */
const SAMPLE_PAGES = 12;
/** GitHub caps paginated lists at 400 pages of 100. */
const MAX_PAGE = 400;
const POINTS = 36;
const STATS_RETRIES = 4;
const STATS_RETRY_MS = 1500;
const DAY_MS = 86_400_000;
const LAST_PAGE_PATTERN = /[?&]page=(\d+)>;\s*rel="last"/;

export class GithubError extends Error {
  status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.status = status;
  }
}

function headers(accept = "application/vnd.github+json"): HeadersInit {
  const token = process.env.GITHUB_TOKEN;
  return {
    Accept: accept,
    "X-GitHub-Api-Version": "2022-11-28",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function gh(path: string, accept?: string): Promise<Response> {
  const res = await fetch(`${API}${path}`, {
    headers: headers(accept),
    next: { revalidate: 3600 },
  });
  if (res.status === 404) {
    throw new GithubError("Repository not found (or it's private).", 404);
  }
  if (res.status === 403 || res.status === 429) {
    throw new GithubError(
      "GitHub rate limit reached. Try again in a few minutes.",
      429
    );
  }
  if (!res.ok) {
    throw new GithubError(`GitHub returned ${res.status}.`);
  }
  return res;
}

/** The stats endpoints answer 202 while GitHub computes them; wait it out. */
async function ghStats<T>(path: string): Promise<T> {
  for (let attempt = 0; attempt < STATS_RETRIES; attempt++) {
    const res = await fetch(`${API}${path}`, {
      headers: headers(),
      cache: "no-store",
    });
    if (res.status === 200) {
      return (await res.json()) as T;
    }
    if (res.status !== 202) {
      await gh(path); // Throws the right error for the status.
    }
    await new Promise((resolve) => setTimeout(resolve, STATS_RETRY_MS));
  }
  throw new GithubError(
    "GitHub is still computing this repo's stats. Try again in a minute.",
    503
  );
}

const isoDay = (time: number) => new Date(time).toISOString().slice(0, 10);

/**
 * Resample a cumulative step series (sorted [time, count]) to evenly spaced
 * dates, interpolating between known points.
 */
function resample(points: [number, number][], end: number): [string, number][] {
  const first = points[0];
  if (!first) {
    return [];
  }
  const start = first[0];
  const span = Math.max(DAY_MS, end - start);
  const out: [string, number][] = [];
  let j = 0;
  for (let i = 0; i < POINTS; i++) {
    const t = start + (span * i) / (POINTS - 1);
    while (j < points.length - 2 && (points[j + 1]?.[0] ?? 0) <= t) {
      j++;
    }
    const [t0, v0] = points[j] ?? first;
    const [t1, v1] = points[j + 1] ?? points[j] ?? first;
    const k = t1 > t0 ? Math.min(1, Math.max(0, (t - t0) / (t1 - t0))) : 1;
    out.push([isoDay(t), Math.round(v0 + (v1 - v0) * k)]);
  }
  return out;
}

/**
 * Cumulative count over time for a paginated list sorted oldest first:
 * sample pages across the list and read the date of their first item.
 */
async function sampledTimeline(
  path: string,
  dateOf: (item: Record<string, unknown>) => string | undefined,
  total: number,
  accept?: string
): Promise<[number, number][]> {
  const pages = Math.min(MAX_PAGE, Math.max(1, Math.ceil(total / 100)));
  const picks = new Set<number>([1]);
  for (let i = 1; i < SAMPLE_PAGES; i++) {
    picks.add(
      Math.max(1, Math.round(1 + ((pages - 1) * i) / (SAMPLE_PAGES - 1)))
    );
  }
  const sep = path.includes("?") ? "&" : "?";
  const results = await Promise.all(
    [...picks].map(async (page) => {
      const res = await gh(`${path}${sep}per_page=100&page=${page}`, accept);
      const items = (await res.json()) as Record<string, unknown>[];
      const out: [number, number][] = [];
      const firstDate = items[0] ? dateOf(items[0]) : undefined;
      if (firstDate) {
        out.push([Date.parse(firstDate), (page - 1) * 100 + 1]);
      }
      const last = items.at(-1);
      const lastDate = last ? dateOf(last) : undefined;
      if (lastDate && items.length > 1) {
        out.push([Date.parse(lastDate), (page - 1) * 100 + items.length]);
      }
      return out;
    })
  );
  const points = results.flat().sort((a, b) => a[0] - b[0]);
  points.push([Date.now(), Math.max(total, points.at(-1)?.[1] ?? 0)]);
  return points;
}

interface RepoInfo {
  full_name: string;
  stargazers_count: number;
  created_at: string;
}

async function lastPageTotal(path: string): Promise<number> {
  const res = await gh(`${path}${path.includes("?") ? "&" : "?"}per_page=1`);
  const link = res.headers.get("link") ?? "";
  const last = LAST_PAGE_PATTERN.exec(link)?.[1];
  if (last) {
    return Number(last);
  }
  return ((await res.json()) as unknown[]).length;
}

const compact = new Intl.NumberFormat("en-US");
const monthYear = new Intl.DateTimeFormat("en-US", {
  month: "short",
  year: "numeric",
});

function cumulativeDataset(
  series: string,
  rows: [string, number][]
): SnapDataset {
  return { x: "Date", xType: "date", series: [series], rows };
}

export async function fetchGithubSeries(
  repo: string,
  metric: SnapGithubMetric
): Promise<SnapGithubImport> {
  const info = (await (await gh(`/repos/${repo}`)).json()) as RepoInfo;
  const name = info.full_name;
  const note = `Source: GitHub · ${name}`;
  const since = monthYear.format(new Date(info.created_at));

  if (metric === "stars") {
    const points = await sampledTimeline(
      `/repos/${name}/stargazers`,
      (item) => item.starred_at as string | undefined,
      info.stargazers_count,
      "application/vnd.github.star+json"
    );
    return {
      dataset: cumulativeDataset("Stars", resample(points, Date.now())),
      title: `${name} stars`,
      sub: `${compact.format(info.stargazers_count)} stars since ${since}`,
      note,
    };
  }

  if (metric === "prs") {
    const path = `/repos/${name}/pulls?state=all&sort=created&direction=asc`;
    const total = await lastPageTotal(path);
    const points = await sampledTimeline(
      path,
      (item) => item.created_at as string | undefined,
      total
    );
    return {
      dataset: cumulativeDataset("Pull requests", resample(points, Date.now())),
      title: `${name} pull requests`,
      sub: `${compact.format(total)} opened since ${since}`,
      note,
    };
  }

  if (metric === "commits") {
    const weeks = await ghStats<{ week: number; total: number }[]>(
      `/repos/${name}/stats/commit_activity`
    );
    // Drop the empty weeks before the first commit (young repos).
    const firstActive = Math.max(
      0,
      weeks.findIndex((week) => week.total > 0)
    );
    const rows = weeks
      .slice(firstActive)
      .map(
        (week) => [isoDay(week.week * 1000), week.total] as [string, number]
      );
    const total = weeks.reduce((sum, week) => sum + week.total, 0);
    return {
      dataset: { x: "Week", xType: "date", series: ["Commits"], rows },
      title: `${name} commits per week`,
      sub: `${compact.format(total)} commits in the last year`,
      note,
    };
  }

  // Contributors: top 100 by commits (the API's limit), by first commit week.
  const authors = await ghStats<
    { weeks: { w: number; c: number }[] }[] | Record<string, never>
  >(`/repos/${name}/stats/contributors`);
  const firsts = (Array.isArray(authors) ? authors : [])
    .map((author) => author.weeks.find((week) => week.c > 0)?.w)
    .filter((w): w is number => typeof w === "number")
    .sort((a, b) => a - b);
  if (firsts.length === 0) {
    throw new GithubError("No contributor history for this repo yet.", 404);
  }
  const points = firsts.map((w, i) => [w * 1000, i + 1] as [number, number]);
  points.push([Date.now(), firsts.length]);
  return {
    dataset: cumulativeDataset("Contributors", resample(points, Date.now())),
    title: `${name} contributors`,
    sub: `${compact.format(firsts.length)}${firsts.length >= 100 ? "+" : ""} people have shipped commits`,
    note,
  };
}

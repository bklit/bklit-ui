import "server-only";

import { AsyncLocalStorage } from "node:async_hooks";
import { unstable_cache } from "next/cache";
import type { SnapDataset } from "@/lib/snap/dataset";
import {
  githubRepoKey,
  type SnapGithubImport,
  type SnapGithubMetric,
} from "@/lib/snap/github";
import {
  githubAuthorization,
  invalidateGithubAppToken,
  usesGithubApp,
} from "@/lib/snap/github-auth";
import { createRateLimiter } from "@/lib/snap/rate-limit";

/*
 * Server side of the Snap GitHub import. One uncached import costs ~2–21
 * GitHub calls (stars read up to 20 history pages, PRs sample 12), so the
 * finished result is kept in Next's Data Cache for a day per (lowercased
 * repo, metric): repeats cost no GitHub calls on any instance.
 *
 * No conditional requests (ETag / If-None-Match): GitHub's 304s are free, but
 * Next's Data Cache keeps neither the ETag nor the body we'd revalidate, so
 * it would take a second store, and with day-long result caching the saving
 * is a handful of calls per repo per day.
 */

const API = "https://api.github.com";
/** Pages sampled for PRs: enough for a smooth curve, light on rate limit. */
const SAMPLE_PAGES = 12;
/** Star history pages (30 weeks each) fetched at most: ~11.5 years. */
const STAR_HISTORY_MAX_PAGES = 20;
const WEEK_MS = 7 * 86_400_000;
/** GitHub caps paginated lists at 400 pages of 100. */
const MAX_PAGE = 400;
const POINTS = 36;
const STATS_RETRIES = 4;
const STATS_RETRY_MS = 1500;
const DAY_MS = 86_400_000;
const LAST_PAGE_PATTERN = /[?&]page=(\d+)>;\s*rel="last"/;
/** How long a finished import stays in the Data Cache. */
export const IMPORT_CACHE_SECONDS = 86_400;
/** Uncached imports allowed per client IP per minute. */
const UNCACHED_PER_MINUTE = 10;
/** Keep this many GitHub calls in reserve (a quarter of small quotas). */
const QUOTA_RESERVE = 100;

export class GithubError extends Error {
  status: number;
  /** Seconds the client should wait before retrying (429s). */
  retryAfter?: number;
  constructor(message: string, status = 502, retryAfter?: number) {
    super(message);
    this.status = status;
    this.retryAfter = retryAfter;
  }
}

/** "in 40 seconds" / "in about 3 minutes" / "in about an hour". */
export function retryText(seconds: number): string {
  if (seconds < 60) {
    return `in ${Math.max(1, Math.ceil(seconds))} seconds`;
  }
  const minutes = Math.ceil(seconds / 60);
  if (minutes >= 55) {
    return "in about an hour";
  }
  return minutes === 1 ? "in about a minute" : `in about ${minutes} minutes`;
}

// ── GitHub quota ────────────────────────────────────────────────────────

/** Last X-RateLimit-* seen on this instance. */
const quota = { remaining: Number.POSITIVE_INFINITY, limit: 0, reset: 0 };

function recordQuota(headers: Headers) {
  const remaining = headers.get("x-ratelimit-remaining");
  const reset = headers.get("x-ratelimit-reset");
  if (remaining === null || reset === null) {
    return;
  }
  quota.remaining = Number(remaining);
  quota.limit = Number(headers.get("x-ratelimit-limit") ?? 0);
  quota.reset = Number(reset) * 1000;
}

/** Seconds until GitHub's quota resets when it's nearly spent, else 0. */
function quotaRetryAfter(now = Date.now()): number {
  if (now >= quota.reset) {
    return 0;
  }
  const reserve = Math.min(QUOTA_RESERVE, Math.floor(quota.limit / 4));
  return quota.remaining < reserve ? Math.ceil((quota.reset - now) / 1000) : 0;
}

// ── Requests ────────────────────────────────────────────────────────────

async function request(path: string): Promise<Response> {
  for (let attempt = 0; ; attempt++) {
    const authorization = await githubAuthorization();
    // No Data Cache per call: the finished import is cached instead.
    const res = await fetch(`${API}${path}`, {
      headers: {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        ...(authorization ? { Authorization: authorization } : {}),
      },
      cache: "no-store",
    });
    recordQuota(res.headers);
    // An installation token can be revoked early; mint a new one once.
    if (res.status === 401 && attempt === 0 && usesGithubApp()) {
      invalidateGithubAppToken();
      continue;
    }
    return res;
  }
}

function assertOk(res: Response) {
  if (res.ok) {
    return;
  }
  if (res.status === 404) {
    throw new GithubError("Repository not found (or it's private).", 404);
  }
  if (res.status === 403 || res.status === 429) {
    const header = Number(res.headers.get("retry-after"));
    const wait =
      header > 0
        ? header
        : Math.max(60, Math.ceil((quota.reset - Date.now()) / 1000));
    throw new GithubError(
      `GitHub's rate limit is spent for now. Try again ${retryText(wait)}.`,
      429,
      wait
    );
  }
  throw new GithubError(`GitHub returned ${res.status}.`);
}

async function gh(path: string): Promise<Response> {
  const res = await request(path);
  assertOk(res);
  return res;
}

/** The stats endpoints answer 202 while GitHub computes them; wait it out. */
async function ghStats<T>(path: string): Promise<T> {
  for (let attempt = 0; attempt < STATS_RETRIES; attempt++) {
    const res = await request(path);
    if (res.status === 200) {
      return (await res.json()) as T;
    }
    if (res.status !== 202) {
      assertOk(res);
    }
    await new Promise((resolve) => setTimeout(resolve, STATS_RETRY_MS));
  }
  // Thrown, so never cached: the next try asks GitHub again.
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
  total: number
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
      const res = await gh(`${path}${sep}per_page=100&page=${page}`);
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

interface StarWeek {
  /** Week start (Sunday 00:00 UTC), Unix seconds. */
  week: number;
  /** Stars gained that week, net of unstars. */
  total: number;
}

/**
 * Running star count over time from /stargazers/history: weekly net new
 * stars, newest first, 30 weeks a page. Page 1's Link rel="last" says how
 * many pages the repo's lifetime spans; the rest load in parallel, up to
 * STAR_HISTORY_MAX_PAGES. `from` is set when older weeks were left out.
 */
async function starTimeline(
  name: string,
  total: number,
  createdAt: number
): Promise<{ points: [number, number][]; from: number | null }> {
  const path = `/repos/${name}/stargazers/history`;
  const firstRes = await gh(path);
  if (firstRes.status === 202) {
    throw new GithubError(
      "GitHub is still computing this repo's stars. Try again in a minute.",
      503
    );
  }
  const lastPage = Number(
    LAST_PAGE_PATTERN.exec(firstRes.headers.get("link") ?? "")?.[1] ?? 1
  );
  const pages = Math.min(lastPage, STAR_HISTORY_MAX_PAGES);
  const rest = await Promise.all(
    Array.from(
      { length: pages - 1 },
      async (_, i) =>
        (await (await gh(`${path}?page=${i + 2}`)).json()) as StarWeek[]
    )
  );
  const weeks = [(await firstRes.json()) as StarWeek[], ...rest]
    .flat()
    .sort((a, b) => a.week - b.week);
  const now = Date.now();
  const first = weeks[0];
  if (!first) {
    return {
      points: [
        [createdAt, 0],
        [now, total],
      ],
      from: null,
    };
  }
  const truncated = lastPage > pages;
  const fetched = weeks.reduce((sum, week) => sum + week.total, 0);
  // Stars from weeks left out (or counted since) make up the difference.
  let running = Math.max(0, total - fetched);
  const points: [number, number][] = [[first.week * 1000, running]];
  for (const week of weeks) {
    running += week.total;
    // A week's stars are all in by its end (the current week: by now).
    points.push([Math.min(now, week.week * 1000 + WEEK_MS), running]);
  }
  points.push([now, total]);
  // Unstars can dip a week below zero net, and the count can move while
  // we page; clamp to keep a running total that never decreases.
  let floor = 0;
  for (const point of points) {
    point[1] = Math.min(total, Math.max(floor, point[1]));
    floor = point[1];
  }
  return { points, from: truncated ? first.week * 1000 : null };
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

async function fetchGithubSeries(
  repo: string,
  metric: SnapGithubMetric
): Promise<SnapGithubImport> {
  const info = (await (await gh(`/repos/${repo}`)).json()) as RepoInfo;
  const name = info.full_name;
  const note = `Source: GitHub · ${name}`;
  const since = monthYear.format(new Date(info.created_at));

  if (metric === "stars") {
    const { points, from } = await starTimeline(
      name,
      info.stargazers_count,
      Date.parse(info.created_at)
    );
    const count = `${compact.format(info.stargazers_count)} stars`;
    return {
      dataset: cumulativeDataset("Stars", resample(points, Date.now())),
      title: `${name} stars`,
      sub: from
        ? `${count}, history since ${monthYear.format(new Date(from))}`
        : `${count} since ${since}`,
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

// ── Cached import ───────────────────────────────────────────────────────

interface ImportContext {
  ip: string;
  /** Set when the Data Cache missed and this request ran the import. */
  computed: boolean;
}

/** Per-request context the cached function reads without it joining the key. */
const importContext = new AsyncLocalStorage<ImportContext>();
const uncachedLimiter = createRateLimiter(
  "github-uncached",
  UNCACHED_PER_MINUTE,
  60
);

/**
 * Runs only on a Data Cache miss, so the quota and per-IP checks gate
 * GitHub calls, never cached hits. Throwing skips caching, so errors and
 * "still computing" answers are retried next time.
 */
async function computeImport(
  repoKey: string,
  metric: SnapGithubMetric
): Promise<SnapGithubImport> {
  const context = importContext.getStore();
  if (context) {
    context.computed = true;
  }
  const quotaWait = quotaRetryAfter();
  if (quotaWait > 0) {
    throw new GithubError(
      `Snap's GitHub quota is nearly used up. Try again ${retryText(quotaWait)}.`,
      429,
      quotaWait
    );
  }
  if (context) {
    const limit = await uncachedLimiter.limit(context.ip);
    if (!limit.success) {
      throw new GithubError(
        `That's a lot of imports. Try again ${retryText(limit.retryAfter)}.`,
        429,
        limit.retryAfter
      );
    }
  }
  return fetchGithubSeries(repoKey, metric);
}

const cachedImport = unstable_cache(computeImport, ["snap-github-import-v2"], {
  revalidate: IMPORT_CACHE_SECONDS,
  tags: ["snap-github"],
});

/** A repo's history as a Snap dataset, from the Data Cache when possible. */
export async function importGithubSeries(
  repo: string,
  metric: SnapGithubMetric,
  ip: string
): Promise<{ result: SnapGithubImport; cached: boolean }> {
  const context: ImportContext = { ip, computed: false };
  const result = await importContext.run(context, () =>
    cachedImport(githubRepoKey(repo), metric)
  );
  return { result, cached: !context.computed };
}

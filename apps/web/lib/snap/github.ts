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

/** Error body from /api/share/github; `retryAfter` (seconds) on 429s. */
export interface SnapGithubError {
  error: string;
  retryAfter?: number;
}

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
/** "." and ".." would walk up the API path. */
const DOT_SEGMENT = /^\.{1,2}$/;
/** GitHub's own limits on user/org and repo names. */
const OWNER_MAX = 39;
const REPO_MAX = 100;

/** Longest input worth parsing: a full repo URL with a path stays well under. */
export const GITHUB_REPO_INPUT_MAX = 200;

/** "owner/repo" from a repo URL, a clone URL or "owner/repo". */
export function parseGithubRepo(input: string): string | null {
  const trimmed = input.trim();
  if (trimmed.length > GITHUB_REPO_INPUT_MAX) {
    return null;
  }
  const match = REPO_PATTERN.exec(trimmed);
  const owner = match?.[1];
  const repo = match?.[2]?.replace(GIT_SUFFIX, "");
  if (
    !(owner && repo) ||
    DOT_SEGMENT.test(owner) ||
    DOT_SEGMENT.test(repo) ||
    owner.length > OWNER_MAX ||
    repo.length > REPO_MAX
  ) {
    return null;
  }
  return `${owner}/${repo}`;
}

/**
 * Cache key for a repo: GitHub names are case-insensitive, so "Vercel/Next.js"
 * and "vercel/next.js" share one cached import.
 */
export function githubRepoKey(repo: string): string {
  return repo.toLowerCase();
}

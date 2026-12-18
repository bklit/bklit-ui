import { NextResponse } from "next/server";
import {
  fetchGithubSeries,
  GithubError,
  parseGithubRepo,
  SNAP_GITHUB_METRICS,
  type SnapGithubMetric,
} from "@/lib/snap/github";

/**
 * GET /api/share/github?repo=owner/repo&metric=stars
 * A repo's history as a Snap dataset. Uses GITHUB_TOKEN when set (5,000
 * requests/hour instead of 60); responses are cached for an hour.
 */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const repo = parseGithubRepo(params.get("repo") ?? "");
  const metric = params.get("metric") as SnapGithubMetric;
  if (!repo) {
    return NextResponse.json(
      { error: "Enter a repo like owner/repo or its GitHub URL." },
      { status: 400 }
    );
  }
  if (!SNAP_GITHUB_METRICS.includes(metric)) {
    return NextResponse.json({ error: "Unknown metric." }, { status: 400 });
  }
  try {
    const result = await fetchGithubSeries(repo, metric);
    return NextResponse.json(result, {
      headers: {
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    });
  } catch (error) {
    const status = error instanceof GithubError ? error.status : 502;
    const message =
      error instanceof GithubError ? error.message : "Couldn't reach GitHub.";
    return NextResponse.json({ error: message }, { status });
  }
}

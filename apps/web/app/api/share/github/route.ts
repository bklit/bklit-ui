import { NextResponse } from "next/server";
import {
  parseGithubRepo,
  SNAP_GITHUB_METRICS,
  type SnapGithubError,
  type SnapGithubMetric,
} from "@/lib/snap/github";
import {
  GithubError,
  importGithubSeries,
  retryText,
} from "@/lib/snap/github-server";
import { createRateLimiter } from "@/lib/snap/rate-limit";
import { clientIp, isCrossSiteRequest } from "@/lib/snap/request-guard";

/** Any request (cached or not) per client IP per minute. */
const requestLimiter = createRateLimiter("github-all", 60, 60);

const NO_STORE = { "Cache-Control": "no-store" };

function errorResponse(message: string, status: number, retryAfter?: number) {
  const body: SnapGithubError = { error: message };
  const headers: Record<string, string> = { ...NO_STORE };
  if (retryAfter) {
    body.retryAfter = retryAfter;
    headers["Retry-After"] = String(retryAfter);
  }
  return NextResponse.json(body, { status, headers });
}

/**
 * GET /api/share/github?repo=owner/repo&metric=stars
 * A repo's history as a Snap dataset (see lib/snap/github-server.ts).
 * Results sit in the Data Cache for a day and on the CDN for 6 hours.
 * Guarded by an origin check and per-IP rate limits (lib/snap/rate-limit.ts).
 */
export async function GET(request: Request) {
  if (
    isCrossSiteRequest(request.headers, process.env.NODE_ENV === "development")
  ) {
    return errorResponse("Cross-site requests aren't allowed.", 403);
  }

  const params = new URL(request.url).searchParams;
  const repo = parseGithubRepo(params.get("repo") ?? "");
  const metric = params.get("metric") as SnapGithubMetric;
  if (!repo) {
    return errorResponse(
      "Enter a repo like owner/repo or its GitHub URL.",
      400
    );
  }
  if (!SNAP_GITHUB_METRICS.includes(metric)) {
    return errorResponse("Unknown metric.", 400);
  }

  const ip = clientIp(request.headers);
  const limit = await requestLimiter.limit(ip);
  if (!limit.success) {
    return errorResponse(
      `That's a lot of imports. Try again ${retryText(limit.retryAfter)}.`,
      429,
      limit.retryAfter
    );
  }

  try {
    const { result, cached } = await importGithubSeries(repo, metric, ip);
    return NextResponse.json(result, {
      headers: {
        "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=86400",
        "X-Snap-Cache": cached ? "HIT" : "MISS",
      },
    });
  } catch (error) {
    if (error instanceof GithubError) {
      return errorResponse(error.message, error.status, error.retryAfter);
    }
    return errorResponse("Couldn't reach GitHub.", 502);
  }
}

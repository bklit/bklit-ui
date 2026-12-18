import "server-only";

import { signGithubAppJwt } from "@/lib/snap/github-jwt";

/**
 * Credentials for GitHub API calls, best first:
 * 1. GitHub App installation token (GITHUB_APP_ID, GITHUB_APP_PRIVATE_KEY,
 *    GITHUB_APP_INSTALLATION_ID): 5,000+ requests/hour, not tied to a person.
 * 2. GITHUB_TOKEN (a personal access token): 5,000 requests/hour.
 * 3. Unauthenticated: 60 requests/hour per outbound IP.
 */

const API = "https://api.github.com";
/** Refresh installation tokens (valid 1 hour) this long before they expire. */
const REFRESH_EARLY_MS = 5 * 60_000;
/** After a failed token exchange, use the fallback for a while. */
const FAILURE_BACKOFF_MS = 60_000;

interface InstallationToken {
  token: string;
  expiresAt: number;
}

let cached: InstallationToken | null = null;
let pending: Promise<InstallationToken> | null = null;
let failedUntil = 0;

function appConfig() {
  const appId = process.env.GITHUB_APP_ID;
  const privateKey = process.env.GITHUB_APP_PRIVATE_KEY;
  const installationId = process.env.GITHUB_APP_INSTALLATION_ID;
  return appId && privateKey && installationId
    ? { appId, privateKey, installationId }
    : null;
}

async function createInstallationToken(): Promise<InstallationToken> {
  const config = appConfig();
  if (!config) {
    throw new Error("GitHub App is not configured.");
  }
  const jwt = signGithubAppJwt(config.appId, config.privateKey);
  const res = await fetch(
    `${API}/app/installations/${encodeURIComponent(config.installationId)}/access_tokens`,
    {
      method: "POST",
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${jwt}`,
        "X-GitHub-Api-Version": "2022-11-28",
      },
      cache: "no-store",
    }
  );
  if (!res.ok) {
    throw new Error(`GitHub App token exchange failed (${res.status}).`);
  }
  const body = (await res.json()) as { token: string; expires_at: string };
  return { token: body.token, expiresAt: Date.parse(body.expires_at) };
}

async function installationToken(): Promise<string> {
  if (cached && cached.expiresAt - REFRESH_EARLY_MS > Date.now()) {
    return cached.token;
  }
  pending ??= createInstallationToken().finally(() => {
    pending = null;
  });
  cached = await pending;
  return cached.token;
}

/** Whether calls go out as the GitHub App (and so can retry a 401). */
export function usesGithubApp(): boolean {
  return appConfig() !== null;
}

/** Drop the cached installation token, e.g. after GitHub answered 401. */
export function invalidateGithubAppToken(): void {
  cached = null;
}

/** `Authorization` header value for GitHub API calls, or null (anonymous). */
export async function githubAuthorization(): Promise<string | null> {
  if (appConfig() && Date.now() >= failedUntil) {
    try {
      return `Bearer ${await installationToken()}`;
    } catch (error) {
      failedUntil = Date.now() + FAILURE_BACKOFF_MS;
      // The message carries only a status code, never the key or token.
      console.warn(
        "[snap/github]",
        error instanceof Error ? error.message : "GitHub App auth failed.",
        "Falling back to GITHUB_TOKEN."
      );
    }
  }
  const token = process.env.GITHUB_TOKEN;
  return token ? `Bearer ${token}` : null;
}

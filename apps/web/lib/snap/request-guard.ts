/**
 * Cheap request checks for /api/share/github.
 *
 * The origin check only stops other websites from making visitors' browsers
 * call us (browsers always send Sec-Fetch-Site / Origin on those). Scripts
 * can omit or forge both headers, so the per-IP rate limit is the real
 * control against quota abuse.
 */

type HeaderSource = Pick<Headers, "get">;

const LOCALHOST = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/;

/** The client IP behind Vercel's proxy ("unknown" shares one bucket). */
export function clientIp(headers: HeaderSource): string {
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) {
    return realIp;
  }
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || "unknown";
}

/**
 * True when a browser on another site sent the request. Same-origin,
 * same-site (our subdomains), direct navigation and header-less clients pass.
 * `allowLocalhost` lets a dev page on any localhost port call the dev server.
 *
 * Sec-Fetch-Site is trusted first: pages can't set it, and it stays right
 * when a proxy or rewrite changes the Host we see. Browsers without it
 * (pre-2023 Safari) fall back to comparing Origin with Host.
 */
export function isCrossSiteRequest(
  headers: HeaderSource,
  allowLocalhost = false
): boolean {
  const origin = headers.get("origin");
  let originHost: string | null = null;
  if (origin) {
    try {
      originHost = new URL(origin).host;
    } catch {
      return true; // "null" (sandboxed iframes, file://) or garbage.
    }
  }
  if (allowLocalhost && originHost && LOCALHOST.test(originHost)) {
    return false;
  }
  const fetchSite = headers.get("sec-fetch-site");
  if (fetchSite) {
    return fetchSite === "cross-site";
  }
  if (originHost) {
    const host = headers.get("x-forwarded-host") ?? headers.get("host");
    return originHost !== host;
  }
  return false;
}

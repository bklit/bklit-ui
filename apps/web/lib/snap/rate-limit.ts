/**
 * Per-client rate limits for /api/share/github.
 *
 * With UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN set, limits are
 * shared by every serverless instance (@upstash/ratelimit). Without them each
 * instance keeps its own in-memory sliding window: best effort, since Vercel
 * runs many instances, but it still blunts a single client hammering one.
 *
 * Recommended extra (no code): a Vercel Firewall rate-limit rule in the
 * project's Firewall tab, e.g. "Request path equals /api/share/github →
 * Rate limit, fixed window 60s, 30 requests, key IP, action Too Many
 * Requests (429)". It runs at the edge before the function (and before the
 * CDN cache), so keep it looser than the limits here.
 */

export interface RateLimitResult {
  success: boolean;
  /** Seconds until the next request would be allowed (0 when allowed). */
  retryAfter: number;
}

export interface RateLimiter {
  limit(key: string): Promise<RateLimitResult>;
}

/** Keys kept before the oldest are dropped, so memory stays bounded. */
const MEMORY_MAX_KEYS = 10_000;

/** Sliding-window log: at most `max` hits in any `windowMs`. */
export class SlidingWindowLimiter {
  private readonly hits = new Map<string, number[]>();
  private readonly max: number;
  private readonly windowMs: number;

  constructor(max: number, windowMs: number) {
    this.max = max;
    this.windowMs = windowMs;
  }

  hit(key: string, now = Date.now()): RateLimitResult {
    const since = now - this.windowMs;
    const recent = (this.hits.get(key) ?? []).filter((time) => time > since);
    if (recent.length >= this.max) {
      this.hits.set(key, recent);
      const oldest = recent[0] ?? now;
      return {
        success: false,
        retryAfter: Math.max(
          1,
          Math.ceil((oldest + this.windowMs - now) / 1000)
        ),
      };
    }
    recent.push(now);
    // Re-insert so Map order tracks recency for eviction.
    this.hits.delete(key);
    this.hits.set(key, recent);
    if (this.hits.size > MEMORY_MAX_KEYS) {
      const oldestKey = this.hits.keys().next().value;
      if (oldestKey !== undefined) {
        this.hits.delete(oldestKey);
      }
    }
    return { success: true, retryAfter: 0 };
  }
}

function upstashConfigured(): boolean {
  return Boolean(
    process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
  );
}

async function createUpstashLimiter(
  name: string,
  max: number,
  windowSeconds: number
): Promise<RateLimiter> {
  const [{ Ratelimit }, { Redis }] = await Promise.all([
    import("@upstash/ratelimit"),
    import("@upstash/redis"),
  ]);
  const limiter = new Ratelimit({
    redis: Redis.fromEnv(),
    limiter: Ratelimit.slidingWindow(max, `${windowSeconds} s`),
    prefix: `snap:${name}`,
  });
  return {
    async limit(key) {
      const { success, reset } = await limiter.limit(key);
      return {
        success,
        retryAfter: success
          ? 0
          : Math.max(1, Math.ceil((reset - Date.now()) / 1000)),
      };
    },
  };
}

/**
 * A limiter allowing `max` requests per `windowSeconds` per key. Falls back
 * to the in-memory window if Upstash is unset or unreachable.
 */
export function createRateLimiter(
  name: string,
  max: number,
  windowSeconds: number
): RateLimiter {
  const memory = new SlidingWindowLimiter(max, windowSeconds * 1000);
  let upstash: Promise<RateLimiter> | null = null;
  return {
    async limit(key) {
      if (upstashConfigured()) {
        try {
          upstash ??= createUpstashLimiter(name, max, windowSeconds);
          return await (await upstash).limit(key);
        } catch {
          console.warn(
            `[snap/rate-limit] Upstash failed for ${name}; using memory.`
          );
        }
      }
      return memory.hit(key);
    },
  };
}

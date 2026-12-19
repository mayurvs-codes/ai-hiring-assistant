export interface RateLimitResult {
  readonly allowed: boolean;
  readonly retryAfterSeconds: number;
}

export interface RateLimiter {
  check(key: string): RateLimitResult;
  size(): number;
}

interface Options {
  /** Requests allowed per client in each window. */
  readonly limit: number;
  readonly windowMs: number;
  /** Oldest clients are dropped past this, so the table cannot grow without bound. */
  readonly maxClients?: number;
  readonly now?: () => number;
}

const DEFAULT_MAX_CLIENTS = 5000;

interface Window {
  start: number;
  count: number;
}

/** In-memory fixed-window limiter. Good enough to blunt abuse of a paid key on a single server. */
export function createRateLimiter(options: Options): RateLimiter {
  const now = options.now ?? Date.now;
  const maxClients = options.maxClients ?? DEFAULT_MAX_CLIENTS;
  const windows = new Map<string, Window>();

  return {
    check(key) {
      const t = now();
      const current = windows.get(key);
      if (!current || t - current.start >= options.windowMs) {
        // Re-insert so the Map's order stays oldest-first.
        windows.delete(key);
        windows.set(key, { start: t, count: 1 });
        while (windows.size > maxClients) {
          const oldest = windows.keys().next().value;
          if (oldest === undefined) break;
          windows.delete(oldest);
        }
        return { allowed: true, retryAfterSeconds: 0 };
      }
      if (current.count >= options.limit) {
        const retryMs = options.windowMs - (t - current.start);
        return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil(retryMs / 1000)) };
      }
      current.count += 1;
      return { allowed: true, retryAfterSeconds: 0 };
    },
    size: () => windows.size,
  };
}

/** Best-effort client identity from proxy headers. Unknown clients share one bucket. */
export function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || "unknown";
}

/** A 429 response for a blocked request. */
export function tooManyRequests(result: RateLimitResult): Response {
  return Response.json(
    { error: "Too many requests. Please wait a moment and try again." },
    { status: 429, headers: { "Retry-After": String(result.retryAfterSeconds) } },
  );
}

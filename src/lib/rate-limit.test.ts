import { describe, expect, test } from "vitest";
import { clientKey, createRateLimiter } from "./rate-limit";

describe("createRateLimiter", () => {
  test("allows up to the limit then blocks within the window", () => {
    const now = 0;
    const limiter = createRateLimiter({ limit: 3, windowMs: 1000, now: () => now });
    expect([1, 2, 3].map(() => limiter.check("a").allowed)).toEqual([true, true, true]);
    const blocked = limiter.check("a");
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });

  test("lets requests through again once the window has passed", () => {
    let now = 0;
    const limiter = createRateLimiter({ limit: 1, windowMs: 1000, now: () => now });
    limiter.check("a");
    expect(limiter.check("a").allowed).toBe(false);
    now = 1001;
    expect(limiter.check("a").allowed).toBe(true);
  });

  test("tracks each client separately", () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 1000, now: () => 0 });
    limiter.check("a");
    expect(limiter.check("b").allowed).toBe(true);
  });

  test("forgets old clients so memory stays bounded", () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 1000, maxClients: 2, now: () => 0 });
    limiter.check("a");
    limiter.check("b");
    limiter.check("c");
    expect(limiter.size()).toBeLessThanOrEqual(2);
  });
});

describe("clientKey", () => {
  test("uses the first address in x-forwarded-for", () => {
    const req = new Request("http://x", { headers: { "x-forwarded-for": "1.2.3.4, 5.6.7.8" } });
    expect(clientKey(req)).toBe("1.2.3.4");
  });

  test("falls back to a shared key when no address is available", () => {
    expect(clientKey(new Request("http://x"))).toBe("unknown");
  });
});

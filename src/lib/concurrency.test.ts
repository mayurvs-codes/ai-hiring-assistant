import { describe, expect, test } from "vitest";
import { mapWithLimit } from "./concurrency";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe("mapWithLimit", () => {
  test("preserves input order in the output", async () => {
    const out = await mapWithLimit([30, 5, 15], 3, async (ms) => {
      await sleep(ms);
      return ms;
    });
    expect(out).toEqual([30, 5, 15]);
  });

  test("never runs more than the limit at once", async () => {
    let running = 0;
    let peak = 0;
    await mapWithLimit(Array.from({ length: 12 }, (_, i) => i), 3, async () => {
      running += 1;
      peak = Math.max(peak, running);
      await sleep(5);
      running -= 1;
    });
    expect(peak).toBeLessThanOrEqual(3);
    expect(peak).toBeGreaterThan(1);
  });

  test("passes the index to the callback", async () => {
    const out = await mapWithLimit(["a", "b"], 2, async (v, i) => `${i}${v}`);
    expect(out).toEqual(["0a", "1b"]);
  });

  test("handles an empty list", async () => {
    expect(await mapWithLimit([], 4, async (x) => x)).toEqual([]);
  });

  test("rejects when a task throws", async () => {
    await expect(
      mapWithLimit([1, 2], 2, async (n) => {
        if (n === 2) throw new Error("boom");
        return n;
      }),
    ).rejects.toThrow("boom");
  });

  test("rejects a non-positive limit", async () => {
    await expect(mapWithLimit([1], 0, async (x) => x)).rejects.toThrow(/limit/i);
  });
});

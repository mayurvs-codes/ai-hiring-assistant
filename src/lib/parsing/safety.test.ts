import { describe, expect, test } from "vitest";
import { hasExpectedSignature, uncompressedZipSize, withTimeout } from "./safety";

const bytes = (...b: number[]) => new Uint8Array(b);

/** A minimal zip that is only central directory entries claiming the given uncompressed sizes. */
function zipClaiming(...sizes: number[]): Uint8Array {
  const entries = sizes.map((size) => {
    const e = new Uint8Array(46);
    const v = new DataView(e.buffer);
    v.setUint32(0, 0x02014b50, true);
    v.setUint32(24, size, true);
    return e;
  });
  const cdSize = entries.length * 46;
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, cdSize, true);
  ev.setUint32(16, 0, true);
  return Uint8Array.from([...entries.flatMap((e) => [...e]), ...eocd]);
}

describe("hasExpectedSignature", () => {
  test("accepts a PDF header and a zip header for the matching extension", () => {
    expect(hasExpectedSignature(".pdf", bytes(0x25, 0x50, 0x44, 0x46, 0x2d))).toBe(true);
    expect(hasExpectedSignature(".docx", bytes(0x50, 0x4b, 0x03, 0x04))).toBe(true);
  });

  test("rejects content that does not match its extension", () => {
    expect(hasExpectedSignature(".pdf", bytes(0x50, 0x4b, 0x03, 0x04))).toBe(false);
    expect(hasExpectedSignature(".docx", bytes(0x25, 0x50, 0x44, 0x46))).toBe(false);
    expect(hasExpectedSignature(".pdf", bytes())).toBe(false);
  });
});

describe("uncompressedZipSize", () => {
  test("sums the declared uncompressed size of every entry", () => {
    expect(uncompressedZipSize(zipClaiming(100, 250))).toBe(350);
  });

  test("returns null when the zip directory cannot be found", () => {
    expect(uncompressedZipSize(bytes(1, 2, 3, 4))).toBeNull();
  });
});

describe("withTimeout", () => {
  test("resolves with the value when it finishes in time", async () => {
    expect(await withTimeout(Promise.resolve(7), 100)).toBe(7);
  });

  test("rejects when the work takes too long", async () => {
    const slow = new Promise((resolve) => setTimeout(resolve, 200));
    await expect(withTimeout(slow, 20)).rejects.toThrow(/timed out/i);
  });
});

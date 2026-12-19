import { describe, expect, test } from "vitest";
import { cleanExtractedText, hashContent, isReadable } from "./text";

describe("cleanExtractedText", () => {
  test("strips pdf-parse page markers", () => {
    expect(cleanExtractedText("Hello\n\n-- 1 of 2 --\n\nWorld")).toBe("Hello\n\nWorld");
  });

  test("normalises CRLF and collapses runs of blank lines", () => {
    expect(cleanExtractedText("a\r\n\r\n\r\n\r\nb")).toBe("a\n\nb");
  });

  test("trims surrounding whitespace and removes null characters", () => {
    expect(cleanExtractedText("  \u0000hi\u0000  ")).toBe("hi");
  });
});

describe("isReadable", () => {
  test("rejects empty text", () => {
    expect(isReadable("")).toBe(false);
  });

  test("rejects text below the minimum length", () => {
    expect(isReadable("too short")).toBe(false);
  });

  test("accepts a normal resume-length text", () => {
    expect(isReadable("Software engineer with five years of experience building web apps.")).toBe(true);
  });
});

describe("hashContent", () => {
  test("is stable for the same text", () => {
    expect(hashContent("abc def")).toBe(hashContent("abc def"));
  });

  test("ignores case and whitespace differences", () => {
    expect(hashContent("Priya  Nair\nEngineer")).toBe(hashContent("priya nair engineer"));
  });

  test("differs for different content", () => {
    expect(hashContent("one")).not.toBe(hashContent("two"));
  });
});

import { describe, expect, test } from "vitest";
import { isQuoteInText, verifyEvidence } from "./verify";

const resume = `Senior Software Engineer, LoanLoop (fintech), 2023 - Present
- Built a document-intake product that uses an LLM API to extract fields from mortgage PDFs into validated JSON.
- Deployed the Next.js and Node.js app on Vercel with CI and monitoring.`;

describe("isQuoteInText", () => {
  test("accepts an exact quote", () => {
    expect(isQuoteInText("uses an LLM API to extract fields", resume)).toBe(true);
  });

  test("ignores case and whitespace differences", () => {
    expect(isQuoteInText("USES an  LLM\nAPI to extract fields", resume)).toBe(true);
  });

  test("ignores bullet markers and curly quotes", () => {
    expect(isQuoteInText("- Deployed the Next.js and Node.js app on Vercel", resume)).toBe(true);
    expect(isQuoteInText("\u201CDeployed the Next.js and Node.js app\u201D", resume)).toBe(true);
  });

  test("rejects a fabricated quote", () => {
    expect(isQuoteInText("Led a team of 40 engineers at Google", resume)).toBe(false);
  });

  test("rejects a paraphrase that is not in the text", () => {
    expect(isQuoteInText("used a language model API for extraction", resume)).toBe(false);
  });

  test("accepts quotes joined with an ellipsis when every part exists", () => {
    expect(isQuoteInText("Built a document-intake product ... into validated JSON", resume)).toBe(true);
  });

  test("rejects an ellipsis quote when one part is invented", () => {
    expect(isQuoteInText("Built a document-intake product ... and won an award", resume)).toBe(false);
  });

  test("rejects quotes too short to be meaningful", () => {
    expect(isQuoteInText("a", resume)).toBe(false);
    expect(isQuoteInText("   ", resume)).toBe(false);
  });
});

describe("verifyEvidence", () => {
  test("flags each quote as verified or not without mutating input", () => {
    const input = ["uses an LLM API to extract fields", "Won the Nobel Prize in physics"];
    const result = verifyEvidence(input, resume);
    expect(result).toEqual([
      { quote: "uses an LLM API to extract fields", verified: true },
      { quote: "Won the Nobel Prize in physics", verified: false },
    ]);
  });

  test("drops blank quotes", () => {
    expect(verifyEvidence(["  ", ""], resume)).toEqual([]);
  });
});

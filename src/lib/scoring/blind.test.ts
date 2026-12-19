import { describe, expect, test } from "vitest";
import { guessCandidateName, redactForBlindMode } from "./blind";

const resume = `Priya Nair
Full-Stack Engineer | priya.nair@example.test | +91 98765 43210 | https://linkedin.com/in/priya

Date of Birth: 4 May 1995
Gender: Female
Nationality: Indian

Experience
Senior Software Engineer, LoanLoop, 2023 - Present
- Built a document-intake product using an LLM API.`;

describe("redactForBlindMode", () => {
  const out = redactForBlindMode(resume);

  test("removes emails, phone numbers and links", () => {
    expect(out).not.toContain("priya.nair@example.test");
    expect(out).not.toContain("98765");
    expect(out).not.toContain("linkedin.com");
  });

  test("replaces the name header", () => {
    expect(out).not.toContain("Priya Nair");
    expect(out.startsWith("[Candidate]")).toBe(true);
  });

  test("removes demographic lines", () => {
    expect(out).not.toMatch(/birth/i);
    expect(out).not.toMatch(/gender/i);
    expect(out).not.toMatch(/nationality/i);
  });

  test("keeps the professional content intact", () => {
    expect(out).toContain("Built a document-intake product using an LLM API.");
    expect(out).toContain("Senior Software Engineer, LoanLoop");
  });

  test("does not replace a first line that is clearly not a name", () => {
    const text = "Experience\n- Built things with TypeScript for five years";
    expect(redactForBlindMode(text)).toBe(text);
  });
});

describe("guessCandidateName", () => {
  test("returns the first line when it looks like a name", () => {
    expect(guessCandidateName(resume)).toBe("Priya Nair");
  });

  test("returns null when the first line is not a name", () => {
    expect(guessCandidateName("Experience\n- Built things")).toBeNull();
    expect(guessCandidateName("")).toBeNull();
  });
});

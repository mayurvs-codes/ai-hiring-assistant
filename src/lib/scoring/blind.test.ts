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

describe("redactForBlindMode name handling", () => {
  test("finds a name below a heading line", () => {
    const out = redactForBlindMode("Resume\nJane Doe\nBuilt APIs for five years at Acme.");
    expect(out).not.toContain("Jane Doe");
  });

  test("finds a name followed by a title or credential", () => {
    expect(redactForBlindMode("Jane Doe, MBA\nBuilt APIs for five years.")).not.toContain("Jane");
    expect(redactForBlindMode("Jane Doe | Software Engineer\nBuilt APIs for five years.")).not.toContain("Jane");
  });

  test("finds a name given on a Name: line", () => {
    expect(redactForBlindMode("Name: Jane Doe\nBuilt APIs for five years.")).not.toContain("Jane Doe");
  });

  test("removes the name everywhere it appears", () => {
    const text = "Jane Doe\nBuilt APIs.\n\nReferences\nAvailable on request from jane doe.";
    expect(redactForBlindMode(text).toLowerCase()).not.toContain("jane doe");
  });

  test("keeps the rest of the text, including words that only look like a name", () => {
    const out = redactForBlindMode("Jane Doe\nSenior Engineer at Acme Corp\nBuilt APIs.");
    expect(out).toContain("Senior Engineer at Acme Corp");
  });
});

describe("guessCandidateName", () => {
  test("skips headings and strips trailing titles", () => {
    expect(guessCandidateName("Curriculum Vitae\nJane Doe, MBA\nx")).toBe("Jane Doe");
    expect(guessCandidateName("Jane Doe | Engineer")).toBe("Jane Doe");
    expect(guessCandidateName("Name: Jane Doe")).toBe("Jane Doe");
  });

  test("returns the first line when it looks like a name", () => {
    expect(guessCandidateName(resume)).toBe("Priya Nair");
  });

  test("returns null when the first line is not a name", () => {
    expect(guessCandidateName("Experience\n- Built things")).toBeNull();
    expect(guessCandidateName("")).toBeNull();
  });
});

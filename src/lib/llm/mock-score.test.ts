import { describe, expect, test } from "vitest";
import { extractRubric } from "../rubric/extract";
import { buildScorePrompt } from "../scoring/score-prompt";
import { isQuoteInText } from "../scoring/verify";
import type { Rubric } from "../schemas";
import { createMockClient } from "./mock";

const JD = "AI-first engineer building web apps with LLM APIs for mortgage clients. ".repeat(3);

async function mockRubric(): Promise<Rubric> {
  return extractRubric(createMockClient(), JD);
}

async function scoreWith(rubric: Rubric, text: string) {
  const raw = await createMockClient().complete({
    task: "score",
    system: "",
    prompt: buildScorePrompt(rubric, text),
  });
  return JSON.parse(raw) as {
    profile: { skills: string[] };
    scores: { criterionId: string; rating: number; evidence: string[] }[];
  };
}

const strong = `Priya Nair
Full-Stack Engineer

Experience
- Built a document-intake product that uses an LLM API to extract fields from mortgage PDFs into validated JSON.
- Designed prompts and retry logic for structured output; added error handling for the LLM API.

Skills
TypeScript, React, Next.js, Node.js, PostgreSQL, LLM APIs, prompt engineering, Vercel`;

const unrelated = `James Okafor
Marketing Manager

Experience
- Ran campaigns for 30 clients and grew organic reach by 120%.
- Managed a team of 5 content creators.

Skills
Social media, content strategy, SEO, Canva, analytics`;

describe("mock score handler", () => {
  test("returns one score per criterion for the given rubric", async () => {
    const rubric = await mockRubric();
    const out = await scoreWith(rubric, strong);
    expect(out.scores.map((s) => s.criterionId)).toEqual(rubric.criteria.map((c) => c.id));
  });

  test("only quotes lines that really exist in the resume", async () => {
    const rubric = await mockRubric();
    const out = await scoreWith(rubric, strong);
    const quotes = out.scores.flatMap((s) => s.evidence);
    expect(quotes.length).toBeGreaterThan(0);
    expect(quotes.every((q) => isQuoteInText(q, strong))).toBe(true);
  });

  test("rates a relevant resume above an unrelated one on the LLM criterion", async () => {
    const rubric = await mockRubric();
    const a = await scoreWith(rubric, strong);
    const b = await scoreWith(rubric, unrelated);
    expect(a.scores[0].rating).toBeGreaterThanOrEqual(2);
    expect(b.scores[0].rating).toBe(0);
    expect(b.scores[0].evidence).toEqual([]);
  });

  test("ignores a skills dump line so keyword stuffing earns nothing", async () => {
    const rubric = await mockRubric();
    const stuffed = `Tom Baker\nEnthusiast\n\nSkills\nAI, ML, LLM, GPT, API, prompting, TypeScript, Python, React, structured output, errors, handling, integration`;
    const out = await scoreWith(rubric, stuffed);
    expect(out.scores[0].rating).toBe(0);
  });

  test("extracts the skills list into the profile", async () => {
    const rubric = await mockRubric();
    const out = await scoreWith(rubric, strong);
    expect(out.profile.skills).toContain("TypeScript");
  });

  test("is deterministic", async () => {
    const rubric = await mockRubric();
    expect(await scoreWith(rubric, strong)).toEqual(await scoreWith(rubric, strong));
  });

  test("throws a clear error when the prompt is not a score prompt", async () => {
    await expect(
      createMockClient().complete({ task: "score", system: "", prompt: "garbage" }),
    ).rejects.toThrow(/mock/i);
  });
});

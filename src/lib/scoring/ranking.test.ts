import { describe, expect, test } from "vitest";
import type { CriterionScore, Rubric } from "../schemas";
import { computeResult, effectiveRating, rankResults } from "./ranking";

const rubric: Rubric = {
  roleTitle: "Engineer",
  criteria: [
    { id: "a", name: "LLM APIs", description: "", weight: 6, mustHave: true },
    { id: "b", name: "Web", description: "", weight: 3, mustHave: false },
    { id: "c", name: "Comms", description: "", weight: 1, mustHave: false },
  ],
};

const verified = [{ quote: "some real quote", verified: true }];
const unverified = [{ quote: "invented quote", verified: false }];

function score(criterionId: string, rating: number, evidence = verified): CriterionScore {
  return { criterionId, rating, evidence, rationale: "" };
}

describe("effectiveRating", () => {
  test("keeps the rating when at least one quote is verified", () => {
    expect(effectiveRating(score("a", 3))).toBe(3);
  });

  test("drops a positive rating to 0 when no quote is verified", () => {
    expect(effectiveRating(score("a", 3, unverified))).toBe(0);
    expect(effectiveRating(score("a", 2, []))).toBe(0);
  });

  test("keeps an explicit 0", () => {
    expect(effectiveRating(score("a", 0, []))).toBe(0);
  });
});

describe("computeResult", () => {
  test("a perfect candidate scores 100", () => {
    const r = computeResult("x", rubric, [score("a", 3), score("b", 3), score("c", 3)]);
    expect(r.totalScore).toBe(100);
    expect(r.knockedOut).toBe(false);
    expect(r.gaps).toEqual([]);
  });

  test("weights the ratings by criterion weight", () => {
    // (6*3/3 + 3*0 + 1*0) / 10 = 60
    const r = computeResult("x", rubric, [score("a", 3), score("b", 0, []), score("c", 0, [])]);
    expect(r.totalScore).toBe(60);
  });

  test("knocks out a candidate with no evidence for a must-have", () => {
    const r = computeResult("x", rubric, [score("a", 0, []), score("b", 3), score("c", 3)]);
    expect(r.knockedOut).toBe(true);
    expect(r.gaps[0]).toBe("Missing must-have: LLM APIs");
  });

  test("an unverified must-have claim also counts as a knockout", () => {
    const r = computeResult("x", rubric, [score("a", 3, unverified), score("b", 3), score("c", 3)]);
    expect(r.knockedOut).toBe(true);
  });

  test("treats criteria the model skipped as 0 and reports them as gaps", () => {
    const r = computeResult("x", rubric, [score("a", 3)]);
    expect(r.scores.map((s) => s.criterionId)).toEqual(["a", "b", "c"]);
    expect(r.gaps).toContain("No evidence of: Web");
  });

  test("ignores scores for criteria that are not in the rubric", () => {
    const r = computeResult("x", rubric, [score("a", 3), score("zzz", 3)]);
    expect(r.scores.map((s) => s.criterionId)).not.toContain("zzz");
  });

  test("returns 0 when every weight is 0", () => {
    const zero: Rubric = {
      ...rubric,
      criteria: rubric.criteria.map((c) => ({ ...c, weight: 0, mustHave: false })),
    };
    expect(computeResult("x", zero, [score("a", 3)]).totalScore).toBe(0);
  });

  test("is deterministic for identical input", () => {
    const input = [score("a", 2), score("b", 1), score("c", 3)];
    expect(computeResult("x", rubric, input)).toEqual(computeResult("x", rubric, input));
  });

  test("rounds to one decimal place", () => {
    const r = computeResult("x", rubric, [score("a", 1), score("b", 1), score("c", 1)]);
    expect(r.totalScore).toBe(33.3);
  });
});

describe("rankResults", () => {
  const make = (candidateId: string, totalScore: number, knockedOut = false) => ({
    candidateId,
    scores: [],
    totalScore,
    knockedOut,
    gaps: [],
  });

  test("orders by score descending", () => {
    const ranked = rankResults([make("a", 50), make("b", 90), make("c", 70)]);
    expect(ranked.map((r) => r.candidateId)).toEqual(["b", "c", "a"]);
  });

  test("puts knocked-out candidates after everyone else, whatever their score", () => {
    const ranked = rankResults([make("a", 95, true), make("b", 40), make("c", 60)]);
    expect(ranked.map((r) => r.candidateId)).toEqual(["c", "b", "a"]);
  });

  test("breaks ties by candidate id so order is stable", () => {
    const ranked = rankResults([make("b", 70), make("a", 70)]);
    expect(ranked.map((r) => r.candidateId)).toEqual(["a", "b"]);
  });

  test("does not mutate its input", () => {
    const input = [make("a", 10), make("b", 20)];
    rankResults(input);
    expect(input.map((r) => r.candidateId)).toEqual(["a", "b"]);
  });
});

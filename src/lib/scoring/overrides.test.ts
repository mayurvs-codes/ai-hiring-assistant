import { describe, expect, test } from "vitest";
import type { CandidateProfile, CandidateResult, Rubric } from "../schemas";
import { applyOverrides, rankWithOverrides } from "./overrides";
import { computeResult } from "./ranking";

const rubric: Rubric = {
  roleTitle: "Engineer",
  criteria: [
    { id: "a", name: "LLM APIs", description: "", weight: 6, mustHave: true },
    { id: "b", name: "Web", description: "", weight: 4, mustHave: false },
  ],
};

const quote = [{ quote: "some real quote here", verified: true }];
const base: CandidateResult = computeResult("x", rubric, [
  { criterionId: "a", rating: 1, evidence: quote, rationale: "" },
  { criterionId: "b", rating: 0, evidence: [], rationale: "" },
]);

describe("applyOverrides", () => {
  test("returns an equivalent result when there are no overrides", () => {
    expect(applyOverrides(base, rubric, undefined)).toEqual(base);
    expect(applyOverrides(base, rubric, {})).toEqual(base);
  });

  test("raising a rating raises the total score", () => {
    const next = applyOverrides(base, rubric, { b: 3 });
    expect(next.totalScore).toBeGreaterThan(base.totalScore);
    expect(next.scores.find((s) => s.criterionId === "b")?.rating).toBe(3);
  });

  test("an override counts even though the model had no verified quote", () => {
    const next = applyOverrides(base, rubric, { b: 2 });
    expect(next.gaps).not.toContain("No evidence of: Web");
  });

  test("marks overridden scores so the UI can tell them apart", () => {
    const next = applyOverrides(base, rubric, { b: 2 });
    const score = next.scores.find((s) => s.criterionId === "b");
    expect(score?.rationale).toBe("Set by recruiter.");
    expect(score?.evidence[0].quote).toBe("Recruiter override");
  });

  test("lowering a must-have to 0 knocks the candidate out", () => {
    expect(base.knockedOut).toBe(false);
    const next = applyOverrides(base, rubric, { a: 0 });
    expect(next.knockedOut).toBe(true);
    expect(next.gaps[0]).toBe("Missing must-have: LLM APIs");
  });

  test("raising a missing must-have clears the knockout", () => {
    const knocked = computeResult("x", rubric, []);
    expect(knocked.knockedOut).toBe(true);
    expect(applyOverrides(knocked, rubric, { a: 2 }).knockedOut).toBe(false);
  });

  test("ignores unknown criteria and clamps or rounds odd ratings", () => {
    const next = applyOverrides(base, rubric, { zzz: 3, b: 9 });
    expect(next.scores.map((s) => s.criterionId)).toEqual(["a", "b"]);
    expect(next.scores[1].rating).toBe(3);
    expect(applyOverrides(base, rubric, { b: -2 }).scores[1].rating).toBe(0);
    expect(applyOverrides(base, rubric, { b: 1.6 }).scores[1].rating).toBe(2);
  });

  test("does not mutate the original result", () => {
    const before = JSON.stringify(base);
    applyOverrides(base, rubric, { a: 0, b: 3 });
    expect(JSON.stringify(base)).toBe(before);
  });
});

describe("rankWithOverrides", () => {
  const profile = (id: string): CandidateProfile => ({
    id,
    fileName: `${id}.pdf`,
    contentHash: id,
    name: id,
    skills: [],
    totalYearsExperience: null,
    roles: [],
    education: [],
  });
  const candidate = (id: string, ratingA: number, ratingB: number) => ({
    rank: 0,
    profile: profile(id),
    result: computeResult(id, rubric, [
      { criterionId: "a", rating: ratingA, evidence: ratingA ? quote : [], rationale: "" },
      { criterionId: "b", rating: ratingB, evidence: ratingB ? quote : [], rationale: "" },
    ]),
  });

  test("re-ranks after an override and renumbers from 1", () => {
    const list = [candidate("high", 3, 3), candidate("low", 1, 0)];
    const ranked = rankWithOverrides(list, rubric, { low: { a: 3, b: 3 }, high: { a: 1, b: 0 } });
    expect(ranked.map((r) => r.profile.id)).toEqual(["low", "high"]);
    expect(ranked.map((r) => r.rank)).toEqual([1, 2]);
  });

  test("keeps the original order when nothing is overridden", () => {
    const list = [candidate("high", 3, 3), candidate("low", 1, 0)];
    const ranked = rankWithOverrides(list, rubric, {});
    expect(ranked.map((r) => r.profile.id)).toEqual(["high", "low"]);
  });
});

import { describe, expect, test } from "vitest";
import {
  criterionScoreSchema,
  platformRecommendationSchema,
  postingSchema,
  rubricSchema,
} from "./schemas";

const validCriterion = {
  id: "c1",
  name: "TypeScript",
  description: "Production TypeScript experience",
  weight: 5,
  mustHave: true,
};

describe("rubricSchema", () => {
  test("accepts a valid rubric", () => {
    const result = rubricSchema.safeParse({
      roleTitle: "Engineer",
      criteria: [validCriterion],
    });
    expect(result.success).toBe(true);
  });

  test("rejects a rubric with no criteria", () => {
    const result = rubricSchema.safeParse({ roleTitle: "Engineer", criteria: [] });
    expect(result.success).toBe(false);
  });

  test("rejects a weight outside 0-10", () => {
    const result = rubricSchema.safeParse({
      roleTitle: "Engineer",
      criteria: [{ ...validCriterion, weight: 11 }],
    });
    expect(result.success).toBe(false);
  });
});

describe("criterionScoreSchema", () => {
  test("rejects a rating above 3", () => {
    const result = criterionScoreSchema.safeParse({
      criterionId: "c1",
      rating: 4,
      evidence: [],
      rationale: "",
    });
    expect(result.success).toBe(false);
  });

  test("rejects a fractional rating", () => {
    const result = criterionScoreSchema.safeParse({
      criterionId: "c1",
      rating: 1.5,
      evidence: [],
      rationale: "",
    });
    expect(result.success).toBe(false);
  });

  test("rejects evidence with an empty quote", () => {
    const result = criterionScoreSchema.safeParse({
      criterionId: "c1",
      rating: 2,
      evidence: [{ quote: "", verified: false }],
      rationale: "",
    });
    expect(result.success).toBe(false);
  });
});

describe("postingSchema", () => {
  test("requires at least one responsibility and requirement", () => {
    const result = postingSchema.safeParse({
      title: "Engineer",
      summary: "Build things",
      responsibilities: [],
      requirements: [],
      niceToHave: [],
      benefits: [],
    });
    expect(result.success).toBe(false);
  });
});

describe("platformRecommendationSchema", () => {
  test("requires a rationale", () => {
    const result = platformRecommendationSchema.safeParse({
      platformId: "linkedin",
      rationale: "",
    });
    expect(result.success).toBe(false);
  });
});

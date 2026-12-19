import { describe, expect, test } from "vitest";
import type { Rubric } from "../schemas";
import {
  addCriterion,
  removeCriterion,
  updateCriterion,
  validateRubric,
} from "./edit";

const rubric: Rubric = {
  roleTitle: "Engineer",
  criteria: [
    { id: "a", name: "A", description: "da", weight: 5, mustHave: true },
    { id: "b", name: "B", description: "db", weight: 3, mustHave: false },
  ],
};

describe("updateCriterion", () => {
  test("returns a new rubric with the change and leaves the original untouched", () => {
    const next = updateCriterion(rubric, "a", { weight: 8 });
    expect(next.criteria[0].weight).toBe(8);
    expect(rubric.criteria[0].weight).toBe(5);
    expect(next).not.toBe(rubric);
  });

  test("clamps weight into 0-10", () => {
    expect(updateCriterion(rubric, "a", { weight: 99 }).criteria[0].weight).toBe(10);
    expect(updateCriterion(rubric, "a", { weight: -4 }).criteria[0].weight).toBe(0);
  });

  test("ignores an unknown id", () => {
    expect(updateCriterion(rubric, "zzz", { weight: 1 })).toEqual(rubric);
  });
});

describe("addCriterion", () => {
  test("appends a criterion with a fresh unique id", () => {
    const next = addCriterion(rubric, { name: "C", description: "dc", weight: 4, mustHave: false });
    expect(next.criteria).toHaveLength(3);
    const ids = next.criteria.map((c) => c.id);
    expect(new Set(ids).size).toBe(3);
    expect(rubric.criteria).toHaveLength(2);
  });
});

describe("removeCriterion", () => {
  test("removes a criterion by id", () => {
    expect(removeCriterion(rubric, "a").criteria.map((c) => c.id)).toEqual(["b"]);
  });

  test("refuses to remove the last remaining criterion", () => {
    const single = removeCriterion(rubric, "a");
    expect(removeCriterion(single, "b").criteria).toHaveLength(1);
  });
});

describe("validateRubric", () => {
  test("returns no problems for a good rubric", () => {
    expect(validateRubric(rubric)).toEqual([]);
  });

  test("flags a blank criterion name", () => {
    const bad = updateCriterion(rubric, "a", { name: "  " });
    expect(validateRubric(bad)).toContain("Every criterion needs a name.");
  });

  test("flags when all weights are zero", () => {
    const bad = updateCriterion(updateCriterion(rubric, "a", { weight: 0 }), "b", { weight: 0 });
    expect(validateRubric(bad)).toContain("At least one criterion needs a weight above 0.");
  });

  test("flags a blank role title", () => {
    expect(validateRubric({ ...rubric, roleTitle: " " })).toContain("The role needs a title.");
  });
});

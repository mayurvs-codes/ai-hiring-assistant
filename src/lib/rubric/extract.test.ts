import { describe, expect, test } from "vitest";
import type { LlmClient } from "../llm/types";
import { rubricSchema } from "../schemas";
import { extractRubric, JobDescriptionError } from "./extract";

const LONG_JD = "We need an engineer who builds web apps with LLM APIs. ".repeat(5);

function clientReturning(payload: unknown): LlmClient {
  return { complete: async () => JSON.stringify(payload) };
}

const llmRubric = {
  roleTitle: "AI Engineer",
  criteria: [
    { name: "LLM integration", description: "Builds with LLM APIs", weight: 9, mustHave: true },
    { name: "Full-stack delivery", description: "Ships frontend and backend", weight: 6, mustHave: false },
    { name: "Client communication", description: "Works with non-technical clients", weight: 4, mustHave: false },
  ],
};

describe("extractRubric", () => {
  test("returns a rubric that satisfies the shared schema", async () => {
    const rubric = await extractRubric(clientReturning(llmRubric), LONG_JD);
    expect(rubricSchema.safeParse(rubric).success).toBe(true);
    expect(rubric.roleTitle).toBe("AI Engineer");
  });

  test("assigns unique ids to every criterion", async () => {
    const rubric = await extractRubric(clientReturning(llmRubric), LONG_JD);
    const ids = rubric.criteria.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.every((id) => id.length > 0)).toBe(true);
  });

  test("sends the job description to the model", async () => {
    let seen = "";
    const client: LlmClient = {
      complete: async (req) => {
        seen = req.prompt;
        return JSON.stringify(llmRubric);
      },
    };
    await extractRubric(client, LONG_JD);
    expect(seen).toContain("LLM APIs");
  });

  test("rejects a job description that is empty", async () => {
    await expect(extractRubric(clientReturning(llmRubric), "   ")).rejects.toBeInstanceOf(
      JobDescriptionError,
    );
  });

  test("rejects a job description that is too short to analyse", async () => {
    await expect(extractRubric(clientReturning(llmRubric), "engineer needed")).rejects.toBeInstanceOf(
      JobDescriptionError,
    );
  });

  test("rejects an absurdly long job description", async () => {
    await expect(
      extractRubric(clientReturning(llmRubric), "x".repeat(20_001)),
    ).rejects.toBeInstanceOf(JobDescriptionError);
  });

  test("caps the number of criteria so the UI stays usable", async () => {
    const many = {
      roleTitle: "X",
      criteria: Array.from({ length: 20 }, (_, i) => ({
        name: `c${i}`,
        description: "d",
        weight: 5,
        mustHave: false,
      })),
    };
    const rubric = await extractRubric(clientReturning(many), LONG_JD);
    expect(rubric.criteria.length).toBeLessThanOrEqual(10);
  });
});

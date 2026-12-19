import { describe, expect, test } from "vitest";
import { loadConfig } from "../env";
import { rubricSchema } from "../schemas";
import { createLlmClient } from "./index";
import { createMockClient } from "./mock";

describe("createMockClient", () => {
  test("returns a parseable rubric response for the rubric task", async () => {
    const client = createMockClient();
    const raw = await client.complete({ task: "rubric", system: "", prompt: "any jd" });
    const parsed = JSON.parse(raw);
    expect(parsed.criteria.length).toBeGreaterThan(2);
    expect(parsed.roleTitle).toBeTruthy();
  });

  test("throws a clear error for a task with no canned response", async () => {
    const client = createMockClient({});
    await expect(
      client.complete({ task: "rubric", system: "", prompt: "x" }),
    ).rejects.toThrow(/mock/i);
  });

  test("canned rubric includes at least one must-have and sane weights", async () => {
    const client = createMockClient();
    const parsed = JSON.parse(await client.complete({ task: "rubric", system: "", prompt: "" }));
    const withIds = {
      ...parsed,
      criteria: parsed.criteria.map((c: object, i: number) => ({ id: `c${i}`, ...c })),
    };
    const result = rubricSchema.safeParse(withIds);
    expect(result.success).toBe(true);
    expect(parsed.criteria.some((c: { mustHave: boolean }) => c.mustHave)).toBe(true);
  });
});

describe("createLlmClient", () => {
  test("returns a mock client when no API key is configured", async () => {
    const client = createLlmClient(loadConfig({}));
    const raw = await client.complete({ task: "rubric", system: "", prompt: "" });
    expect(JSON.parse(raw).criteria).toBeDefined();
  });
});

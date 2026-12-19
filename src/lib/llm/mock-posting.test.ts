import fs from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";
import { generatePosting } from "../posting/generate";
import { createMockClient } from "./mock";

const jd = fs.readFileSync(path.resolve(import.meta.dirname, "../../../fixtures/job-description.txt"), "utf8");

describe("mock client for posting tasks", () => {
  test("generatePosting works end to end offline", async () => {
    const out = await generatePosting(createMockClient(), jd);
    expect(out.posting.title).toBe("AI-First Software Engineer (Remote)");
    expect(out.posting.responsibilities.length).toBeGreaterThan(0);
    expect(out.recommendations.length).toBeGreaterThanOrEqual(3);
  });

  test("recommends boards that suit a remote engineering role", async () => {
    const out = await generatePosting(createMockClient(), jd);
    const ids = out.recommendations.map((r) => r.platform.id);
    expect(ids).toContain("linkedin");
    expect(ids).toContain("weworkremotely");
  });

  test("is deterministic", async () => {
    const a = await generatePosting(createMockClient(), jd);
    const b = await generatePosting(createMockClient(), jd);
    expect(a).toEqual(b);
  });

  test("throws a clear mock error for an unreadable posting prompt", async () => {
    await expect(
      createMockClient().complete({ task: "posting", system: "", prompt: "garbage" }),
    ).rejects.toThrow(/mock/i);
    await expect(
      createMockClient().complete({ task: "platforms", system: "", prompt: "garbage" }),
    ).rejects.toThrow(/mock/i);
  });
});

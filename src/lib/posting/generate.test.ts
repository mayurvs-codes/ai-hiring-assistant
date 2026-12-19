import { describe, expect, test } from "vitest";
import type { LlmClient, LlmRequest } from "../llm/types";
import { LlmOutputError } from "../llm/structured";
import { JobDescriptionError } from "../rubric/extract";
import { generatePosting } from "./generate";

const JD = "We need a remote full-stack engineer who builds web apps with LLM APIs for mortgage clients. ".repeat(2);

const posting = {
  title: "AI Engineer",
  summary: "Build LLM features.",
  responsibilities: ["Ship apps"],
  requirements: ["TypeScript"],
  niceToHave: [],
  benefits: ["[Add your compensation and benefits here]"],
};

function clientWith(replies: Partial<Record<LlmRequest["task"], string[]>>) {
  const requests: LlmRequest[] = [];
  const queues = Object.fromEntries(Object.entries(replies).map(([k, v]) => [k, [...(v ?? [])]]));
  const client: LlmClient = {
    async complete(req) {
      requests.push(req);
      const next = queues[req.task]?.shift();
      if (next === undefined) throw new Error(`no reply for ${req.task}`);
      return next;
    },
  };
  return { client, requests };
}

const recs = (...items: [string, string][]) =>
  JSON.stringify({ recommendations: items.map(([platformId, rationale]) => ({ platformId, rationale })) });

describe("generatePosting", () => {
  test("returns the posting and recommendations with full platform details", async () => {
    const { client } = clientWith({
      posting: [JSON.stringify(posting)],
      platforms: [recs(["linkedin", "Broad reach"], ["weworkremotely", "Remote tech"])],
    });
    const out = await generatePosting(client, JD);
    expect(out.posting.title).toBe("AI Engineer");
    expect(out.recommendations.map((r) => r.platform.id)).toEqual(["linkedin", "weworkremotely"]);
    expect(out.recommendations[0].platform.name).toBe("LinkedIn");
    expect(out.recommendations[0].rationale).toBe("Broad reach");
  });

  test("drops platform ids the model invented", async () => {
    const { client } = clientWith({
      posting: [JSON.stringify(posting)],
      platforms: [recs(["madeupboard", "x"], ["linkedin", "ok"])],
    });
    const out = await generatePosting(client, JD);
    expect(out.recommendations.map((r) => r.platform.id)).toEqual(["linkedin"]);
  });

  test("falls back to rule-based picks when every id is invented", async () => {
    const { client } = clientWith({
      posting: [JSON.stringify(posting)],
      platforms: [recs(["nope1", "x"], ["nope2", "y"])],
    });
    const out = await generatePosting(client, JD);
    expect(out.recommendations.length).toBeGreaterThan(0);
  });

  test("falls back when the platform step returns unusable output twice", async () => {
    const { client } = clientWith({
      posting: [JSON.stringify(posting)],
      platforms: ["garbage", "still garbage"],
    });
    const out = await generatePosting(client, JD);
    expect(out.recommendations.length).toBeGreaterThan(0);
  });

  test("sends the real platform ids to the model", async () => {
    const { client, requests } = clientWith({
      posting: [JSON.stringify(posting)],
      platforms: [recs(["linkedin", "ok"])],
    });
    await generatePosting(client, JD);
    const platformPrompt = requests.find((r) => r.task === "platforms")?.prompt ?? "";
    expect(platformPrompt).toContain("weworkremotely");
  });

  test("fails with LlmOutputError when the posting itself is unusable", async () => {
    const { client } = clientWith({ posting: ["nope", "nope again"] });
    await expect(generatePosting(client, JD)).rejects.toBeInstanceOf(LlmOutputError);
  });

  test("rejects an empty or too-short job description before calling the model", async () => {
    const { client, requests } = clientWith({});
    await expect(generatePosting(client, "  ")).rejects.toBeInstanceOf(JobDescriptionError);
    await expect(generatePosting(client, "engineer")).rejects.toBeInstanceOf(JobDescriptionError);
    expect(requests).toHaveLength(0);
  });
});

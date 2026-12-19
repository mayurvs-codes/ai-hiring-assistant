import fs from "node:fs";
import path from "node:path";
import { beforeAll, describe, expect, test } from "vitest";
import { createMockClient } from "../llm/mock";
import type { LlmClient } from "../llm/types";
import { parseBatch } from "../parsing/batch";
import type { ParseResult } from "../parsing/types";
import { extractRubric } from "../rubric/extract";
import type { Rubric } from "../schemas";
import { analyzeBatch, type AnalysisProgress, type ScoreCache } from "./analyze";
import { mockScoreReply } from "../llm/mock-score";

const fixtures = path.resolve(import.meta.dirname, "../../../fixtures");
const expected = JSON.parse(fs.readFileSync(path.join(fixtures, "expected.json"), "utf8")) as {
  resumes: { file: string; tier: string }[];
};
const tierOf = (file: string) => expected.resumes.find((r) => r.file === file)?.tier;

let rubric: Rubric;
let parsed: ParseResult[];

beforeAll(async () => {
  const jd = fs.readFileSync(path.join(fixtures, "job-description.txt"), "utf8");
  rubric = await extractRubric(createMockClient(), jd);
  const files = expected.resumes.map((r) => ({
    name: r.file,
    data: new Uint8Array(fs.readFileSync(path.join(fixtures, "resumes", r.file))),
  }));
  parsed = await parseBatch(files, { maxFileSizeBytes: 5_000_000, maxResumesPerBatch: 25 });
});

/** Wrap a client so tests can count calls. */
function counting(inner: LlmClient) {
  const state = { calls: 0 };
  const client: LlmClient = {
    async complete(req) {
      state.calls += 1;
      return inner.complete(req);
    },
  };
  return { client, state };
}

describe("analyzeBatch on the fixture set", () => {
  test("ranks every readable, unique resume and skips the rest with reasons", async () => {
    const out = await analyzeBatch(createMockClient(), rubric, parsed, { blind: false });
    expect(out.ranked).toHaveLength(12);
    expect(out.skipped.map((s) => s.fileName).sort()).toEqual([
      "08_priya_nair_resume_final.pdf",
      "09_scanned_resume.pdf",
    ]);
    expect(out.skipped.every((s) => s.reason.length > 0)).toBe(true);
    expect(out.failed).toEqual([]);
  });

  test("assigns consecutive ranks starting at 1", async () => {
    const out = await analyzeBatch(createMockClient(), rubric, parsed, { blind: false });
    expect(out.ranked.map((r) => r.rank)).toEqual(Array.from({ length: 12 }, (_, i) => i + 1));
  });

  test("every strong resume outranks every weak one and none is knocked out", async () => {
    const out = await analyzeBatch(createMockClient(), rubric, parsed, { blind: false });
    const rankOf = (file: string) => out.ranked.find((r) => r.profile.fileName === file)!.rank;
    const files = out.ranked.map((r) => r.profile.fileName);
    const tops = files.filter((f) => tierOf(f) === "top");
    const bottoms = files.filter((f) => tierOf(f) === "bottom");
    expect(tops.length).toBeGreaterThan(0);
    expect(bottoms.length).toBeGreaterThan(0);
    expect(Math.max(...tops.map(rankOf))).toBeLessThan(Math.min(...bottoms.map(rankOf)));
    for (const file of tops) {
      expect(out.ranked.find((r) => r.profile.fileName === file)!.result.knockedOut).toBe(false);
    }
  });

  test("gives the same ranking on every run", async () => {
    const a = await analyzeBatch(createMockClient(), rubric, parsed, { blind: false });
    const b = await analyzeBatch(createMockClient(), rubric, parsed, { blind: false });
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  test("blind mode still ranks everyone and keeps display names", async () => {
    const out = await analyzeBatch(createMockClient(), rubric, parsed, { blind: true });
    expect(out.ranked).toHaveLength(12);
    expect(out.ranked.every((r) => r.profile.name !== null)).toBe(true);
  });
});

describe("analyzeBatch behaviour", () => {
  test("a deliberately faked quote earns no points", async () => {
    const faking: LlmClient = {
      async complete(req) {
        const reply = JSON.parse(mockScoreReply(req));
        for (const s of reply.scores) {
          s.rating = 3;
          s.evidence = ["Invented achievement that appears nowhere in any resume"];
        }
        return JSON.stringify(reply);
      },
    };
    const out = await analyzeBatch(faking, rubric, parsed, { blind: false });
    expect(out.ranked.every((r) => r.result.knockedOut && r.result.totalScore === 0)).toBe(true);
  });

  test("reuses cached results instead of calling the model again", async () => {
    const cache: ScoreCache = new Map();
    const first = counting(createMockClient());
    await analyzeBatch(first.client, rubric, parsed, { blind: false, cache });
    expect(first.state.calls).toBe(12);

    const second = counting(createMockClient());
    const out = await analyzeBatch(second.client, rubric, parsed, { blind: false, cache });
    expect(second.state.calls).toBe(0);
    expect(out.ranked).toHaveLength(12);
  });

  test("does not reuse cache across different rubrics", async () => {
    const cache: ScoreCache = new Map();
    await analyzeBatch(createMockClient(), rubric, parsed, { blind: false, cache });
    const changed: Rubric = {
      ...rubric,
      criteria: rubric.criteria.map((c, i) => (i === 0 ? { ...c, weight: 1 } : c)),
    };
    const second = counting(createMockClient());
    await analyzeBatch(second.client, changed, parsed, { blind: false, cache });
    expect(second.state.calls).toBe(12);
  });

  test("reports progress for every resume, ending at total", async () => {
    const events: AnalysisProgress[] = [];
    await analyzeBatch(createMockClient(), rubric, parsed, {
      blind: false,
      onProgress: (e) => events.push(e),
    });
    expect(events).toHaveLength(12);
    expect(events.every((e) => e.total === 12)).toBe(true);
    expect(events.map((e) => e.done)).toEqual(Array.from({ length: 12 }, (_, i) => i + 1));
  });

  test("one failing resume is reported and does not stop the others", async () => {
    const inner = createMockClient();
    const flaky: LlmClient = {
      async complete(req) {
        if (req.prompt.includes("Priya Nair") && req.prompt.includes("LoanLoop")) {
          throw new Error("provider exploded: secret-internal-detail");
        }
        return inner.complete(req);
      },
    };
    const out = await analyzeBatch(flaky, rubric, parsed, { blind: false });
    expect(out.failed.map((f) => f.fileName)).toEqual(["01_priya_nair.pdf"]);
    expect(out.failed[0].reason).not.toContain("secret-internal-detail");
    expect(out.ranked).toHaveLength(11);
  });

  test("stops calling the model once the request is aborted", async () => {
    const { client, state } = counting(createMockClient());
    const controller = new AbortController();
    controller.abort();
    const out = await analyzeBatch(client, rubric, parsed, { blind: false, signal: controller.signal });
    expect(state.calls).toBe(0);
    expect(out.ranked).toHaveLength(0);
    expect(out.failed).toHaveLength(12);
  });

  test("flags a resume that was cut for length so a missing quote is not a mystery", async () => {
    const long = parsed.map((p) =>
      p.status === "ok" ? { ...p, text: p.text + "\n" + "Filler sentence about unrelated work. ".repeat(600) } : p,
    );
    const out = await analyzeBatch(createMockClient(), rubric, long, { blind: false });
    expect(out.ranked.every((r) => r.profile.truncated === true)).toBe(true);
    const short = await analyzeBatch(createMockClient(), rubric, parsed, { blind: false });
    expect(short.ranked.some((r) => r.profile.truncated)).toBe(false);
  });

  test("returns empty output for an empty batch", async () => {
    const out = await analyzeBatch(createMockClient(), rubric, [], { blind: false });
    expect(out).toEqual({ ranked: [], skipped: [], failed: [] });
  });
});

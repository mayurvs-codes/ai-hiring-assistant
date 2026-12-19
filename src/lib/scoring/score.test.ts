import { describe, expect, test } from "vitest";
import type { LlmClient, LlmRequest } from "../llm/types";
import type { Rubric } from "../schemas";
import { buildScorePrompt, parseScorePrompt } from "./score-prompt";
import { MAX_RESUME_CHARS, scoreCandidate } from "./score";

const rubric: Rubric = {
  roleTitle: "AI Engineer",
  criteria: [
    { id: "c1", name: "LLM APIs", description: "Integrates LLM APIs", weight: 8, mustHave: true },
    { id: "c2", name: "Web", description: "Builds web apps", weight: 4, mustHave: false },
  ],
};

const resumeText = `Priya Nair
Engineer | priya.nair@example.test | +91 98765 43210

Experience
- Built a document-intake product that uses an LLM API to extract fields from mortgage PDFs.
- Delivered React and Node.js features for an e-commerce platform.`;

const input = { fileName: "priya.pdf", text: resumeText, contentHash: "abcdef0123456789abcdef" };

const profile = { skills: ["React"], totalYearsExperience: 5, roles: [], education: [] };

function clientReturning(payload: unknown) {
  const requests: LlmRequest[] = [];
  const client: LlmClient = {
    async complete(req) {
      requests.push(req);
      return JSON.stringify(payload);
    },
  };
  return { client, requests };
}

describe("score prompt", () => {
  test("round-trips the rubric and resume", () => {
    const parsed = parseScorePrompt(buildScorePrompt(rubric, resumeText));
    expect(parsed?.rubric).toEqual(rubric);
    expect(parsed?.resume).toBe(resumeText);
  });

  test("still parses after a retry suffix is appended", () => {
    const prompt = buildScorePrompt(rubric, resumeText) + "\n\nYour previous reply was rejected: x.";
    expect(parseScorePrompt(prompt)?.resume).toBe(resumeText);
  });

  test("returns null for an unrelated prompt", () => {
    expect(parseScorePrompt("hello")).toBeNull();
  });
});

describe("scoreCandidate", () => {
  const good = {
    profile,
    scores: [
      { criterionId: "c1", rating: 3, evidence: ["uses an LLM API to extract fields"], rationale: "r1" },
      { criterionId: "c2", rating: 2, evidence: ["Delivered React and Node.js features"], rationale: "r2" },
    ],
  };

  test("verifies real quotes and computes the score in code", async () => {
    const { client } = clientReturning(good);
    const out = await scoreCandidate(client, rubric, input, { blind: false });
    expect(out.result.scores[0].evidence[0].verified).toBe(true);
    // (8*3/3 + 4*2/3) / 12 = 0.8889
    expect(out.result.totalScore).toBe(88.9);
    expect(out.result.knockedOut).toBe(false);
  });

  test("an invented quote earns no points", async () => {
    const faked = {
      profile,
      scores: [
        { criterionId: "c1", rating: 3, evidence: ["Led an LLM research lab at DeepMind"], rationale: "" },
        { criterionId: "c2", rating: 0, evidence: [], rationale: "" },
      ],
    };
    const { client } = clientReturning(faked);
    const out = await scoreCandidate(client, rubric, input, { blind: false });
    expect(out.result.scores[0].evidence[0].verified).toBe(false);
    expect(out.result.knockedOut).toBe(true);
    expect(out.result.totalScore).toBe(0);
  });

  test("ignores scores for unknown criteria and fills in missing ones", async () => {
    const { client } = clientReturning({
      profile,
      scores: [{ criterionId: "nope", rating: 3, evidence: ["uses an LLM API"], rationale: "" }],
    });
    const out = await scoreCandidate(client, rubric, input, { blind: false });
    expect(out.result.scores.map((s) => s.criterionId)).toEqual(["c1", "c2"]);
    expect(out.result.knockedOut).toBe(true);
  });

  test("sets the candidate id from the content hash and the name from the resume", async () => {
    const { client } = clientReturning(good);
    const out = await scoreCandidate(client, rubric, input, { blind: false });
    expect(out.profile.id).toBe("abcdef012345");
    expect(out.result.candidateId).toBe("abcdef012345");
    expect(out.profile.name).toBe("Priya Nair");
    expect(out.profile.fileName).toBe("priya.pdf");
  });

  test("blind mode hides identity from the model but keeps the name for display", async () => {
    const { client, requests } = clientReturning(good);
    const out = await scoreCandidate(client, rubric, input, { blind: true });
    expect(requests[0].prompt).not.toContain("priya.nair@example.test");
    expect(requests[0].prompt).not.toContain("Priya Nair");
    expect(out.profile.name).toBe("Priya Nair");
    expect(out.result.scores[0].evidence[0].verified).toBe(true);
  });

  test("truncates very long resumes before sending", async () => {
    const { client, requests } = clientReturning(good);
    const long = { ...input, text: resumeText + "\n" + "filler line\n".repeat(5000) };
    await scoreCandidate(client, rubric, long, { blind: false });
    const sent = parseScorePrompt(requests[0].prompt)?.resume ?? "";
    expect(sent.length).toBeLessThanOrEqual(MAX_RESUME_CHARS);
  });

  test("clamps nothing silently: an out-of-range rating makes the model output invalid", async () => {
    const bad = { profile, scores: [{ criterionId: "c1", rating: 9, evidence: [], rationale: "" }] };
    const { client } = clientReturning(bad);
    await expect(scoreCandidate(client, rubric, input, { blind: false })).rejects.toThrow(/invalid/i);
  });
});

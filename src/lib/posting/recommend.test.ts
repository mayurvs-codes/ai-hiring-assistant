import { describe, expect, test } from "vitest";
import type { Posting } from "../schemas";
import { PLATFORMS } from "./platforms";
import { fallbackRecommendations, resolveRecommendations } from "./recommend";

const remoteTechPosting: Posting = {
  title: "AI-First Software Engineer (Remote)",
  summary: "Mortgage marketing agency hiring a remote full-stack engineer to build LLM features.",
  responsibilities: ["Build full-stack web apps with TypeScript and LLM APIs"],
  requirements: ["2+ years of software engineering"],
  niceToHave: ["Fintech or mortgage background"],
  benefits: [],
};

const designPosting: Posting = {
  title: "Senior Product Designer",
  summary: "Onsite design role for a large enterprise bank.",
  responsibilities: ["Lead UX design across banking products"],
  requirements: ["8 years of UI design experience"],
  niceToHave: [],
  benefits: [],
};

describe("PLATFORMS", () => {
  test("has unique ids, https urls and a description for each platform", () => {
    const ids = PLATFORMS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(PLATFORMS.length).toBeGreaterThanOrEqual(8);
    for (const p of PLATFORMS) {
      expect(p.url.startsWith("https://")).toBe(true);
      expect(p.audience.length).toBeGreaterThan(10);
      expect(p.focus.length).toBeGreaterThan(0);
    }
  });
});

describe("fallbackRecommendations", () => {
  test("returns at most max items, all from the list, each with a rationale", () => {
    const recs = fallbackRecommendations(remoteTechPosting, PLATFORMS, 4);
    expect(recs.length).toBeLessThanOrEqual(4);
    expect(recs.length).toBeGreaterThan(0);
    const ids = new Set(PLATFORMS.map((p) => p.id));
    for (const r of recs) {
      expect(ids.has(r.platformId)).toBe(true);
      expect(r.rationale.length).toBeGreaterThan(5);
    }
  });

  test("favours remote and tech boards for a remote engineering role", () => {
    const top = fallbackRecommendations(remoteTechPosting, PLATFORMS, 4).map((r) => r.platformId);
    expect(top).toContain("weworkremotely");
    expect(top).toContain("linkedin");
  });

  test("does not push remote-only boards for an onsite design role", () => {
    const top = fallbackRecommendations(designPosting, PLATFORMS, 3).map((r) => r.platformId);
    expect(top).not.toContain("weworkremotely");
    expect(top).not.toContain("remoteok");
  });

  test("is deterministic", () => {
    expect(fallbackRecommendations(remoteTechPosting, PLATFORMS, 5)).toEqual(
      fallbackRecommendations(remoteTechPosting, PLATFORMS, 5),
    );
  });
});

describe("resolveRecommendations", () => {
  test("drops ids that are not in the list", () => {
    const out = resolveRecommendations(
      [
        { platformId: "linkedin", rationale: "broad reach" },
        { platformId: "madeupboard", rationale: "invented" },
      ],
      PLATFORMS,
      5,
    );
    expect(out.map((r) => r.platformId)).toEqual(["linkedin"]);
  });

  test("removes duplicates, keeping the first", () => {
    const out = resolveRecommendations(
      [
        { platformId: "linkedin", rationale: "first" },
        { platformId: "linkedin", rationale: "second" },
      ],
      PLATFORMS,
      5,
    );
    expect(out).toEqual([{ platformId: "linkedin", rationale: "first" }]);
  });

  test("caps the number of results", () => {
    const many = PLATFORMS.map((p) => ({ platformId: p.id, rationale: "ok" }));
    expect(resolveRecommendations(many, PLATFORMS, 3)).toHaveLength(3);
  });
});

import { describe, expect, test } from "vitest";
import type { Posting } from "../schemas";
import { postingToMarkdown, postingToText } from "./format";

const posting: Posting = {
  title: "AI Engineer",
  summary: "Build LLM features for clients.",
  responsibilities: ["Ship web apps", "Write prompts"],
  requirements: ["2+ years of TypeScript"],
  niceToHave: ["Fintech background"],
  benefits: ["[Add your compensation and benefits here]"],
};

describe("postingToText", () => {
  const text = postingToText(posting);

  test("starts with the title and includes the summary", () => {
    expect(text.startsWith("AI Engineer")).toBe(true);
    expect(text).toContain("Build LLM features for clients.");
  });

  test("lists each section with bullets", () => {
    expect(text).toContain("Responsibilities");
    expect(text).toContain("- Ship web apps");
    expect(text).toContain("- 2+ years of TypeScript");
    expect(text).toContain("Nice to have");
    expect(text).toContain("Benefits");
  });

  test("omits sections that are empty", () => {
    const slim = postingToText({ ...posting, niceToHave: [], benefits: [] });
    expect(slim).not.toContain("Nice to have");
    expect(slim).not.toContain("Benefits");
  });
});

describe("postingToMarkdown", () => {
  const md = postingToMarkdown(posting);

  test("uses a heading for the title and sections", () => {
    expect(md.startsWith("# AI Engineer")).toBe(true);
    expect(md).toContain("## Responsibilities");
    expect(md).toContain("- Write prompts");
  });

  test("omits empty sections", () => {
    expect(postingToMarkdown({ ...posting, niceToHave: [] })).not.toContain("## Nice to have");
  });
});

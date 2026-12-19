import fs from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";
import { postingSchema } from "../schemas";
import { draftPostingFromJd } from "./draft";

const sampleJd = fs.readFileSync(
  path.resolve(import.meta.dirname, "../../../fixtures/job-description.txt"),
  "utf8",
);

describe("draftPostingFromJd", () => {
  test("pulls the title from the first line", () => {
    expect(draftPostingFromJd(sampleJd).title).toBe("AI-First Software Engineer (Remote)");
  });

  test("splits responsibilities, requirements and nice-to-haves", () => {
    const p = draftPostingFromJd(sampleJd);
    expect(p.responsibilities).toHaveLength(4);
    expect(p.requirements).toHaveLength(4);
    expect(p.niceToHave).toHaveLength(3);
    expect(p.requirements[0]).toContain("2+ years");
  });

  test("uses the about section as the summary", () => {
    expect(draftPostingFromJd(sampleJd).summary).toContain("marketing agency");
  });

  test("never invents benefits: leaves a placeholder for the recruiter", () => {
    expect(draftPostingFromJd(sampleJd).benefits).toEqual(["[Add your compensation and benefits here]"]);
  });

  test("keeps benefits the JD actually lists", () => {
    const jd = "Engineer\n\nResponsibilities\n- Build things\n\nRequirements\n- Know things\n\nBenefits\n- 30 days leave\n- Learning budget";
    expect(draftPostingFromJd(jd).benefits).toEqual(["30 days leave", "Learning budget"]);
  });

  test("always satisfies the posting schema, even for unstructured text", () => {
    const messy = "We need someone great at building web apps with LLMs. Remote. Apply now if you love shipping fast.";
    expect(postingSchema.safeParse(draftPostingFromJd(messy)).success).toBe(true);
  });

  test("handles bullets written with different markers", () => {
    const jd = "Role\n\nResponsibilities\n• One thing\n* Another thing\n\nRequirements\n- A skill";
    const p = draftPostingFromJd(jd);
    expect(p.responsibilities).toEqual(["One thing", "Another thing"]);
  });
});

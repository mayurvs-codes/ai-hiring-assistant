import { z } from "zod";
import { generateStructured } from "../llm/structured";
import type { LlmClient } from "../llm/types";
import type { Rubric } from "../schemas";

export const MIN_JD_CHARS = 80;
export const MAX_JD_CHARS = 20_000;
export const MAX_CRITERIA = 10;

/** The job description is unusable (empty, too short, or too long). */
export class JobDescriptionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "JobDescriptionError";
  }
}

/** What we ask the model for: the same as a Rubric, minus ids, which we assign ourselves. */
const llmRubricSchema = z.object({
  roleTitle: z.string().min(1),
  criteria: z
    .array(
      z.object({
        name: z.string().min(1),
        description: z.string().min(1),
        weight: z.number().min(0).max(10),
        mustHave: z.boolean(),
      }),
    )
    .min(1),
});

const SYSTEM_PROMPT = `You are an expert technical recruiter. Turn a job description into a scoring rubric.
Rules:
- Produce 4 to 8 criteria. Each must be judgeable from evidence in a resume.
- weight is 0-10: how much the criterion matters relative to the others.
- mustHave is true ONLY for hard requirements the JD states as required.
- Do not include criteria about age, gender, nationality, name, photo or other protected traits.
- Reply with ONLY a JSON object: {"roleTitle": string, "criteria": [{"name": string, "description": string, "weight": number, "mustHave": boolean}]}`;

export function validateJobDescription(jd: string): string {
  const trimmed = jd.trim();
  if (trimmed.length === 0) throw new JobDescriptionError("Paste a job description first.");
  if (trimmed.length < MIN_JD_CHARS) {
    throw new JobDescriptionError("The job description is too short to analyse.");
  }
  if (trimmed.length > MAX_JD_CHARS) {
    throw new JobDescriptionError(`The job description is over ${MAX_JD_CHARS} characters.`);
  }
  return trimmed;
}

export async function extractRubric(client: LlmClient, jobDescription: string): Promise<Rubric> {
  const jd = validateJobDescription(jobDescription);
  const draft = await generateStructured(client, {
    task: "rubric",
    system: SYSTEM_PROMPT,
    prompt: `Job description:\n"""\n${jd}\n"""`,
    schema: llmRubricSchema,
  });
  return {
    roleTitle: draft.roleTitle.trim(),
    criteria: draft.criteria.slice(0, MAX_CRITERIA).map((c, i) => ({
      id: `c${i + 1}`,
      name: c.name.trim(),
      description: c.description.trim(),
      weight: c.weight,
      mustHave: c.mustHave,
    })),
  };
}

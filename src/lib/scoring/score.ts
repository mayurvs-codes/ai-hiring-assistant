import { z } from "zod";
import { generateStructured } from "../llm/structured";
import type { LlmClient } from "../llm/types";
import type { CandidateProfile, CandidateResult, CriterionScore, Rubric } from "../schemas";
import { guessCandidateName, redactForBlindMode } from "./blind";
import { looksLikePromptInjection } from "./injection";
import { computeResult } from "./ranking";
import { buildScorePrompt, SCORE_SYSTEM_PROMPT } from "./score-prompt";
import { verifyEvidence } from "./verify";

export const MAX_RESUME_CHARS = 15_000;
const CANDIDATE_ID_LENGTH = 12;

const llmScoreSchema = z.object({
  profile: z.object({
    skills: z.array(z.string()),
    totalYearsExperience: z.number().min(0).nullable(),
    roles: z.array(
      z.object({
        title: z.string(),
        company: z.string().nullable(),
        years: z.number().min(0).nullable(),
      }),
    ),
    education: z.array(z.string()),
  }),
  scores: z.array(
    z.object({
      criterionId: z.string(),
      rating: z.number().int().min(0).max(3),
      evidence: z.array(z.string()),
      rationale: z.string(),
    }),
  ),
});

export interface ScoreInput {
  readonly fileName: string;
  readonly text: string;
  readonly contentHash: string;
}

export interface ScoredCandidate {
  readonly profile: CandidateProfile;
  readonly result: CandidateResult;
}

/**
 * Score one resume. The model supplies ratings and quotes; verification, weighting,
 * knockouts and totals are all computed here in code.
 */
export async function scoreCandidate(
  client: LlmClient,
  rubric: Rubric,
  input: ScoreInput,
  options: { blind: boolean },
): Promise<ScoredCandidate> {
  const shown = options.blind ? redactForBlindMode(input.text) : input.text;
  const sourceText = shown.slice(0, MAX_RESUME_CHARS);
  const truncated = shown.length > MAX_RESUME_CHARS;

  const draft = await generateStructured(client, {
    task: "score",
    system: SCORE_SYSTEM_PROMPT,
    prompt: buildScorePrompt(rubric, sourceText),
    schema: llmScoreSchema,
  });

  const knownIds = new Set(rubric.criteria.map((c) => c.id));
  const scores: CriterionScore[] = draft.scores
    .filter((s) => knownIds.has(s.criterionId))
    .map((s) => ({
      criterionId: s.criterionId,
      rating: s.rating,
      evidence: verifyEvidence(s.evidence, sourceText),
      rationale: s.rationale,
    }));

  const candidateId = input.contentHash.slice(0, CANDIDATE_ID_LENGTH);
  return {
    profile: {
      id: candidateId,
      fileName: input.fileName,
      contentHash: input.contentHash,
      name: guessCandidateName(input.text),
      ...draft.profile,
      ...(truncated ? { truncated } : {}),
      ...(looksLikePromptInjection(input.text)
        ? { reviewNote: "Contains text that tries to instruct the scorer. Check this resume by hand." }
        : {}),
    },
    result: computeResult(candidateId, rubric, scores),
  };
}

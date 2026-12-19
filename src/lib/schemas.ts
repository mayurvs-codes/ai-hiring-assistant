import { z } from "zod";

/** One scored dimension of a role, derived from the JD and editable by the recruiter. */
export const criterionSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(100),
  description: z.string().min(1).max(500),
  /** Relative importance; normalised at ranking time. */
  weight: z.number().min(0).max(10),
  /** A must-have scoring 0 knocks the candidate out of the shortlist. */
  mustHave: z.boolean(),
});
export type Criterion = z.infer<typeof criterionSchema>;

export const rubricSchema = z.object({
  roleTitle: z.string().min(1).max(100),
  criteria: z.array(criterionSchema).min(1).max(12),
});
export type Rubric = z.infer<typeof rubricSchema>;

/** Structured facts pulled from a resume. All fields come from the text, never inferred. */
export const candidateProfileSchema = z.object({
  id: z.string().min(1),
  fileName: z.string().min(1),
  contentHash: z.string().min(1),
  name: z.string().nullable(),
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
  /** True when the resume was longer than the scorer reads, so late evidence may be missing. */
  truncated: z.boolean().optional(),
  /** Set when something about the resume needs a human look (e.g. text that tries to steer the scorer). */
  reviewNote: z.string().optional(),
});
export type CandidateProfile = z.infer<typeof candidateProfileSchema>;

/** A quote lifted from the resume that supports a score. */
export const evidenceSchema = z.object({
  quote: z.string().min(1),
  /** Set by the verifier after checking the quote exists in the source text. */
  verified: z.boolean(),
});
export type Evidence = z.infer<typeof evidenceSchema>;

export const criterionScoreSchema = z.object({
  criterionId: z.string().min(1),
  /** 0 = no evidence, 1 = weak, 2 = solid, 3 = strong. */
  rating: z.number().int().min(0).max(3),
  evidence: z.array(evidenceSchema),
  rationale: z.string(),
});
export type CriterionScore = z.infer<typeof criterionScoreSchema>;

export const candidateResultSchema = z.object({
  candidateId: z.string().min(1),
  scores: z.array(criterionScoreSchema),
  /** Computed in code from scores and rubric weights, never by the model. */
  totalScore: z.number().min(0).max(100),
  knockedOut: z.boolean(),
  gaps: z.array(z.string()),
});
export type CandidateResult = z.infer<typeof candidateResultSchema>;

export const postingSchema = z.object({
  title: z.string().min(1),
  summary: z.string().min(1),
  responsibilities: z.array(z.string()).min(1),
  requirements: z.array(z.string()).min(1),
  niceToHave: z.array(z.string()),
  benefits: z.array(z.string()),
});
export type Posting = z.infer<typeof postingSchema>;

export const platformRecommendationSchema = z.object({
  /** Must match an id in the curated platforms list. */
  platformId: z.string().min(1),
  rationale: z.string().min(1),
});
export type PlatformRecommendation = z.infer<typeof platformRecommendationSchema>;

import type { CandidateResult, CriterionScore, Rubric } from "../schemas";
import type { RankedCandidate } from "./analyze";
import { computeResult, rankResults } from "./ranking";

/** candidateId -> criterionId -> rating chosen by the recruiter. */
export type Overrides = Readonly<Record<string, Readonly<Record<string, number>>>>;

export const OVERRIDE_QUOTE = "Recruiter override";
const MIN_RATING = 0;
const MAX_RATING = 3;

const clampRating = (r: number) => Math.min(MAX_RATING, Math.max(MIN_RATING, Math.round(r)));

function overrideScore(criterionId: string, rating: number): CriterionScore {
  const value = clampRating(rating);
  return {
    criterionId,
    rating: value,
    // A recruiter's call stands without a resume quote, so it is marked as verified.
    evidence: value > 0 ? [{ quote: OVERRIDE_QUOTE, verified: true }] : [],
    rationale: "Set by recruiter.",
  };
}

/** Recompute a result with the recruiter's ratings in place of the model's. Pure. */
export function applyOverrides(
  result: CandidateResult,
  rubric: Rubric,
  overrides: Readonly<Record<string, number>> | undefined,
): CandidateResult {
  if (!overrides) return result;
  const knownIds = new Set(rubric.criteria.map((c) => c.id));
  const active = Object.entries(overrides).filter(([id]) => knownIds.has(id));
  if (active.length === 0) return result;

  const overridden = new Map(active.map(([id, rating]) => [id, overrideScore(id, rating)]));
  const kept = result.scores.filter((s) => !overridden.has(s.criterionId));
  return computeResult(result.candidateId, rubric, [...kept, ...overridden.values()]);
}

/** Apply every candidate's overrides, then rank again and renumber from 1. */
export function rankWithOverrides(
  candidates: readonly RankedCandidate[],
  rubric: Rubric,
  overrides: Overrides,
): RankedCandidate[] {
  const profiles = new Map(candidates.map((c) => [c.profile.id, c.profile]));
  const results = candidates.map((c) => applyOverrides(c.result, rubric, overrides[c.profile.id]));
  return rankResults(results).map((result, index) => ({
    rank: index + 1,
    profile: profiles.get(result.candidateId)!,
    result,
  }));
}

import type { CandidateResult, CriterionScore, Rubric } from "../schemas";

const MAX_RATING = 3;

/**
 * A positive rating only counts when at least one quote was verified against the resume.
 * This is what keeps the model from earning points with invented evidence.
 */
export function effectiveRating(score: CriterionScore): number {
  if (score.rating === 0) return 0;
  return score.evidence.some((e) => e.verified) ? score.rating : 0;
}

const round1 = (n: number) => Math.round(n * 10) / 10;

/** Build the final result in code from model ratings: weights, knockouts and gaps are not up to the model. */
export function computeResult(
  candidateId: string,
  rubric: Rubric,
  rawScores: readonly CriterionScore[],
): CandidateResult {
  const scores: CriterionScore[] = rubric.criteria.map(
    (criterion) =>
      rawScores.find((s) => s.criterionId === criterion.id) ?? {
        criterionId: criterion.id,
        rating: 0,
        evidence: [],
        rationale: "Not assessed.",
      },
  );

  const totalWeight = rubric.criteria.reduce((sum, c) => sum + c.weight, 0);
  const weighted = rubric.criteria.reduce((sum, c, i) => {
    return sum + (c.weight * effectiveRating(scores[i])) / MAX_RATING;
  }, 0);
  const totalScore = totalWeight === 0 ? 0 : round1((weighted / totalWeight) * 100);

  const missing = rubric.criteria.filter((_, i) => effectiveRating(scores[i]) === 0);
  const mustHaveGaps = missing.filter((c) => c.mustHave).map((c) => `Missing must-have: ${c.name}`);
  const otherGaps = missing.filter((c) => !c.mustHave).map((c) => `No evidence of: ${c.name}`);

  return {
    candidateId,
    scores,
    totalScore,
    knockedOut: mustHaveGaps.length > 0,
    gaps: [...mustHaveGaps, ...otherGaps],
  };
}

/** Eligible candidates first by score, knocked-out ones last. Ties break by id for a stable order. */
export function rankResults(results: readonly CandidateResult[]): CandidateResult[] {
  return [...results].sort((a, b) => {
    if (a.knockedOut !== b.knockedOut) return a.knockedOut ? 1 : -1;
    if (a.totalScore !== b.totalScore) return b.totalScore - a.totalScore;
    return a.candidateId.localeCompare(b.candidateId);
  });
}

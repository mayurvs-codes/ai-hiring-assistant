"use client";

import { RATING_LABELS } from "@/lib/display";
import type { CandidateResult, CriterionScore, Rubric } from "@/lib/schemas";
import { effectiveRating } from "@/lib/scoring/ranking";

interface Props {
  rubric: Rubric;
  /** Result including the recruiter's overrides. */
  result: CandidateResult;
  /** The model's own result, so its evidence stays visible even after an override. */
  original: CandidateResult;
  overrides: Readonly<Record<string, number>>;
  onOverride: (criterionId: string, rating: number | null) => void;
}

function EvidenceList({ score }: { score: CriterionScore | undefined }) {
  if (!score || score.evidence.length === 0) {
    return <p className="text-xs text-zinc-500">No supporting quote in the resume.</p>;
  }
  return (
    <ul className="space-y-1">
      {score.evidence.map((e, i) => (
        <li key={`${i}:${e.quote}`} className="text-sm">
          <span
            className={e.verified ? "text-emerald-600" : "text-amber-600"}
            title={e.verified ? "Found in the resume" : "Not found in the resume, so ignored"}
          >
            {e.verified ? "✓ " : "⚠ "}
          </span>
          <q className={e.verified ? "" : "text-zinc-500 line-through"}>{e.quote}</q>
          {!e.verified && <span className="ml-2 text-xs text-amber-600">not found in resume, ignored</span>}
        </li>
      ))}
    </ul>
  );
}

function RatingPicker({ criterion, current, onPick }: { criterion: string; current: number; onPick: (r: number) => void }) {
  return (
    <div role="group" aria-label={`${criterion} rating`} className="inline-flex overflow-hidden rounded border border-zinc-300 dark:border-zinc-700">
      {RATING_LABELS.map((label, rating) => (
        <button
          key={label}
          type="button"
          aria-pressed={current === rating}
          aria-label={`${criterion}: ${rating}, ${label}`}
          title={label}
          onClick={() => onPick(rating)}
          className={`px-2.5 py-1 text-xs ${
            current === rating ? "bg-foreground text-background" : "hover:bg-zinc-100 dark:hover:bg-zinc-900"
          }`}
        >
          {rating}
        </button>
      ))}
    </div>
  );
}

export function CriterionBreakdown({ rubric, result, original, overrides, onOverride }: Props) {
  return (
    <ul className="space-y-4">
      {rubric.criteria.map((criterion) => {
        const score = result.scores.find((s) => s.criterionId === criterion.id);
        const aiScore = original.scores.find((s) => s.criterionId === criterion.id);
        const aiRating = aiScore ? effectiveRating(aiScore) : 0;
        const overridden = criterion.id in overrides;
        return (
          <li key={criterion.id} className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-medium">{criterion.name}</span>
              <span className="text-xs text-zinc-500">
                weight {criterion.weight}
                {criterion.mustHave && " · must-have"}
              </span>
              <span className="ml-auto flex items-center gap-2">
                <RatingPicker
                  criterion={criterion.name}
                  current={score ? effectiveRating(score) : 0}
                  onPick={(rating) => onOverride(criterion.id, rating === aiRating ? null : rating)}
                />
                {overridden && (
                  <button type="button" onClick={() => onOverride(criterion.id, null)} className="text-xs underline">
                    Reset (AI: {aiRating})
                  </button>
                )}
              </span>
            </div>
            {aiScore?.rationale && !overridden && <p className="text-xs text-zinc-500">{aiScore.rationale}</p>}
            {overridden && <p className="text-xs text-blue-600">Adjusted by you. AI rated {aiRating}.</p>}
            <EvidenceList score={aiScore} />
          </li>
        );
      })}
    </ul>
  );
}

import { RATING_LABELS } from "@/lib/display";
import type { Rubric } from "@/lib/schemas";
import type { RankedCandidate } from "@/lib/scoring/analyze";

interface Props {
  rubric: Rubric;
  candidates: readonly RankedCandidate[];
  nameOf: (candidate: RankedCandidate) => string;
}

export function CompareTable({ rubric, candidates, nameOf }: Props) {
  return (
    <div className="overflow-x-auto card">
      <table className="w-full min-w-[480px] text-left text-sm">
        <caption className="px-4 py-2 text-left font-medium">Side-by-side comparison</caption>
        <thead>
          <tr className="border-b border-line">
            <th scope="col" className="px-4 py-2 font-medium">Criterion</th>
            {candidates.map((c) => (
              <th key={c.profile.id} scope="col" className="px-4 py-2 font-medium">
                {nameOf(c)}
                <span className="block text-xs font-normal text-muted">
                  #{c.rank} · {c.result.totalScore.toFixed(1)}
                </span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rubric.criteria.map((criterion) => (
            <tr key={criterion.id} className="border-b border-line last:border-0">
              <th scope="row" className="px-4 py-2 font-normal">
                {criterion.name}
                {criterion.mustHave && <span className="ml-1 text-xs text-muted">(must-have)</span>}
              </th>
              {candidates.map((c) => {
                const rating = c.result.scores.find((s) => s.criterionId === criterion.id)?.rating ?? 0;
                const verified = c.result.scores
                  .find((s) => s.criterionId === criterion.id)
                  ?.evidence.some((e) => e.verified);
                const effective = verified ? rating : 0;
                return (
                  <td key={c.profile.id} className="px-4 py-2">
                    <span className="tabular-nums">{effective}</span>{" "}
                    <span className="text-xs text-muted">{RATING_LABELS[effective]}</span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

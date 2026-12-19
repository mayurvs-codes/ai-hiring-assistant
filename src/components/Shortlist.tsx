"use client";

import { useMemo, useState } from "react";
import type { AnalysisResult } from "@/lib/client/analyze";
import { displayName, fileLabel } from "@/lib/display";
import type { Rubric } from "@/lib/schemas";
import type { RankedCandidate } from "@/lib/scoring/analyze";
import { rankWithOverrides, type Overrides } from "@/lib/scoring/overrides";
import { CandidateCard, type Decision } from "./CandidateCard";
import { CompareTable } from "./CompareTable";

interface Props {
  result: AnalysisResult;
  rubric: Rubric;
}

type Filter = "all" | "shortlisted" | "rejected";
const MAX_COMPARE = 3;

function withOverride(all: Overrides, candidateId: string, criterionId: string, rating: number | null): Overrides {
  const { [candidateId]: current = {}, ...others } = all;
  const { [criterionId]: _removed, ...rest } = current;
  void _removed;
  const next = rating === null ? rest : { ...rest, [criterionId]: rating };
  return Object.keys(next).length === 0 ? others : { ...others, [candidateId]: next };
}

function Notices({ result }: { result: AnalysisResult }) {
  if (result.skipped.length === 0 && result.failed.length === 0) return null;
  return (
    <details className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
      <summary className="cursor-pointer font-medium">
        {result.skipped.length + result.failed.length} file(s) were not ranked
      </summary>
      <ul className="mt-2 space-y-1">
        {[...result.skipped, ...result.failed].map((f, i) => (
          <li key={`${i}:${f.fileName}`}>
            <strong>{f.fileName}</strong>: {f.reason}
          </li>
        ))}
      </ul>
    </details>
  );
}

export function Shortlist({ result, rubric }: Props) {
  const [overrides, setOverrides] = useState<Overrides>({});
  const [decisions, setDecisions] = useState<Record<string, Decision>>({});
  const [filter, setFilter] = useState<Filter>("all");
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [reveal, setReveal] = useState(false);

  const ranked = useMemo(() => rankWithOverrides(result.ranked, rubric, overrides), [result, rubric, overrides]);
  const originals = useMemo(() => new Map(result.ranked.map((c) => [c.profile.id, c.result])), [result]);
  const display = { blind: result.blind, reveal };
  const nameOf = (c: RankedCandidate) => displayName(c.profile, display);

  const visible = ranked.filter((c) => filter === "all" || decisions[c.profile.id] === filter);
  const comparing = ranked.filter((c) => compareIds.includes(c.profile.id));
  const eligible = ranked.filter((c) => !c.result.knockedOut).length;
  const shortlisted = Object.values(decisions).filter((d) => d === "shortlisted").length;

  function setDecision(id: string, decision: Decision | undefined) {
    setDecisions(({ [id]: _old, ...rest }) => {
      void _old;
      return decision ? { ...rest, [id]: decision } : rest;
    });
  }

  function toggleCompare(id: string) {
    setCompareIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id].slice(0, MAX_COMPARE)));
  }

  if (ranked.length === 0) {
    return (
      <div className="space-y-4">
        <p>No resumes could be ranked.</p>
        <Notices result={result} />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {result.mock && (
        <p className="rounded bg-amber-100 px-3 py-2 text-sm text-amber-900">
          Demo mode: scores come from a simple keyword matcher, not an AI model. Add a Gemini or Anthropic API key for real analysis.
        </p>
      )}
      {result.blind && (
        <p className="flex flex-wrap items-center gap-3 rounded bg-blue-50 px-3 py-2 text-sm text-blue-900">
          Blind mode: names and contact details were hidden from scoring.
          <button type="button" onClick={() => setReveal(!reveal)} className="underline">
            {reveal ? "Hide names again" : "Reveal names"}
          </button>
        </p>
      )}
      <p className="text-sm text-zinc-600 dark:text-zinc-400" aria-live="polite">
        {ranked.length} ranked · {eligible} meet every must-have · {ranked.length - eligible} missing a must-have ·{" "}
        {shortlisted} shortlisted
      </p>
      <div role="group" aria-label="Filter candidates" className="flex gap-2 text-sm">
        {(["all", "shortlisted", "rejected"] as const).map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => setFilter(f)}
            className={`rounded-full border px-3 py-1 capitalize ${filter === f ? "bg-foreground text-background" : ""}`}
          >
            {f}
          </button>
        ))}
      </div>

      {comparing.length >= 2 && <CompareTable rubric={rubric} candidates={comparing} nameOf={nameOf} />}

      {visible.length === 0 ? (
        <p className="text-sm text-zinc-500">Nothing here yet. Use Shortlist or Reject on a candidate.</p>
      ) : (
        <ul className="space-y-3">
          {visible.map((candidate) => (
            <CandidateCard
              key={candidate.profile.id}
              candidate={candidate}
              original={originals.get(candidate.profile.id) ?? candidate.result}
              rubric={rubric}
              name={nameOf(candidate)}
              file={fileLabel(candidate.profile, display)}
              decision={decisions[candidate.profile.id]}
              overrides={overrides[candidate.profile.id] ?? {}}
              comparing={compareIds.includes(candidate.profile.id)}
              compareDisabled={compareIds.length >= MAX_COMPARE}
              onDecision={(d) => setDecision(candidate.profile.id, d)}
              onOverride={(criterionId, rating) =>
                setOverrides((all) => withOverride(all, candidate.profile.id, criterionId, rating))
              }
              onToggleCompare={() => toggleCompare(candidate.profile.id)}
            />
          ))}
        </ul>
      )}
      <Notices result={result} />
    </div>
  );
}

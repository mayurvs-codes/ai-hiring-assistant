"use client";

import { useState } from "react";
import type { CandidateResult, Rubric } from "@/lib/schemas";
import type { RankedCandidate } from "@/lib/scoring/analyze";
import { CriterionBreakdown } from "./CriterionBreakdown";
import { ScoreBar } from "./ScoreBar";

export type Decision = "shortlisted" | "rejected";

interface Props {
  candidate: RankedCandidate;
  original: CandidateResult;
  rubric: Rubric;
  name: string;
  file: string | null;
  decision: Decision | undefined;
  overrides: Readonly<Record<string, number>>;
  comparing: boolean;
  compareDisabled: boolean;
  onDecision: (decision: Decision | undefined) => void;
  onOverride: (criterionId: string, rating: number | null) => void;
  onToggleCompare: () => void;
}

function toneFor(score: number, knockedOut: boolean) {
  if (knockedOut) return "bad" as const;
  return score >= 60 ? ("good" as const) : ("warn" as const);
}

function Insight({ result }: { result: CandidateResult }) {
  const missing = result.gaps
    .filter((g) => g.startsWith("Missing must-have"))
    .map((g) => g.replace("Missing must-have: ", ""));
  if (result.knockedOut) {
    const phrase = missing.length === 1 ? "is a must-have" : "are must-haves";
    return (
      <p className="rounded bg-red-50 px-3 py-2 text-sm text-red-800 dark:bg-red-950 dark:text-red-200">
        <strong>Why not:</strong> {missing.join(", ")} {phrase} and no supporting evidence was found in the
        resume.
      </p>
    );
  }
  if (result.gaps.length === 0) return null;
  return (
    <p className="rounded bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200">
      <strong>Worth probing in an interview:</strong>{" "}
      {result.gaps.map((g) => g.replace("No evidence of: ", "")).join(", ")}
    </p>
  );
}

function DecisionButton({
  label,
  who,
  active,
  onClick,
}: {
  label: string;
  who: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={`${label} ${who}`}
      aria-pressed={active}
      onClick={onClick}
      className={`rounded-full border px-3 py-1 text-sm ${
        active ? "bg-foreground text-background" : "border-zinc-300 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-900"
      }`}
    >
      {label}
    </button>
  );
}

export function CandidateCard(props: Props) {
  const { candidate, original, rubric, name, file, decision, overrides } = props;
  const { result, profile } = candidate;
  const [open, setOpen] = useState(false);
  const adjusted = Object.keys(overrides).length > 0;

  return (
    <li
      className={`rounded-lg border border-zinc-200 dark:border-zinc-800 ${
        decision === "rejected" ? "opacity-60" : ""
      }`}
    >
      <div className="flex items-start gap-4 p-4">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-sm font-semibold dark:bg-zinc-800">
          {candidate.rank}
        </div>
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-semibold">{name}</h3>
            {result.knockedOut && <span className="rounded bg-red-100 px-2 py-0.5 text-xs text-red-800">Missing must-have</span>}
            {adjusted && <span className="rounded bg-blue-100 px-2 py-0.5 text-xs text-blue-800">Adjusted by you</span>}
            {profile.truncated && (
              <span
                className="rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-900"
                title="This resume is longer than the scorer reads, so evidence near the end may be missing."
              >
                Long resume, partly read
              </span>
            )}
          </div>
          {profile.reviewNote && (
            <p role="note" className="rounded bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950 dark:text-amber-200">
              <strong>Check by hand:</strong> {profile.reviewNote}
            </p>
          )}
          {file && <p className="text-xs text-zinc-500">{file}</p>}
          <div className="flex items-center gap-3">
            <ScoreBar value={result.totalScore} label={`Score for ${name}`} tone={toneFor(result.totalScore, result.knockedOut)} />
            <span className="w-20 shrink-0 text-right text-sm tabular-nums">{result.totalScore.toFixed(1)} / 100</span>
          </div>
          {profile.skills.length > 0 && (
            <p className="truncate text-xs text-zinc-500">{profile.skills.slice(0, 8).join(" · ")}</p>
          )}
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          <div className="flex gap-2">
            <DecisionButton
              label="Shortlist"
              who={name}
              active={decision === "shortlisted"}
              onClick={() => props.onDecision(decision === "shortlisted" ? undefined : "shortlisted")}
            />
            <DecisionButton
              label="Reject"
              who={name}
              active={decision === "rejected"}
              onClick={() => props.onDecision(decision === "rejected" ? undefined : "rejected")}
            />
          </div>
          <label className="flex items-center gap-1.5 text-xs">
            <input
              type="checkbox"
              aria-label={`Compare ${name}`}
              checked={props.comparing}
              disabled={props.compareDisabled && !props.comparing}
              onChange={props.onToggleCompare}
            />
            Compare
          </label>
        </div>
      </div>
      <div className="border-t border-zinc-200 px-4 py-2 dark:border-zinc-800">
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="text-sm font-medium underline">
          {open ? "Hide details" : "Why this rank?"}
        </button>
        {open && (
          <div className="mt-3 space-y-4 pb-2">
            <Insight result={result} />
            <CriterionBreakdown
              rubric={rubric}
              result={result}
              original={original}
              overrides={overrides}
              onOverride={props.onOverride}
            />
          </div>
        )}
      </div>
    </li>
  );
}

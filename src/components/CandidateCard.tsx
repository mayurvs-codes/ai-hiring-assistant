"use client";

import { useState } from "react";
import type { CandidateResult, Rubric } from "@/lib/schemas";
import type { RankedCandidate } from "@/lib/scoring/analyze";
import { CriterionBreakdown } from "./CriterionBreakdown";
import { effectiveRating } from "@/lib/scoring/ranking";
import { ScoreRing } from "./ScoreRing";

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

const PIP_TONES = ["bg-surface-muted", "bg-amber-400", "bg-emerald-400", "bg-emerald-600"] as const;

/** One small 0-3 meter per criterion, so a card shows strengths and gaps at a glance. */
function CriterionPips({ rubric, result }: { rubric: Rubric; result: CandidateResult }) {
  return (
    <ul className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2 xl:grid-cols-3" aria-label="Rating per criterion">
      {rubric.criteria.map((criterion) => {
        const score = result.scores.find((s) => s.criterionId === criterion.id);
        const rating = score ? effectiveRating(score) : 0;
        return (
          <li
            key={criterion.id}
            title={`${criterion.name}: ${rating} of 3${criterion.mustHave ? " (must-have)" : ""}`}
            className="flex min-w-0 items-center gap-2 text-xs text-muted"
          >
            <span className="flex gap-0.5" aria-hidden="true">
              {[1, 2, 3].map((step) => (
                <span key={step} className={`h-1.5 w-3 rounded-full ${step <= rating ? PIP_TONES[rating] : "bg-surface-muted"}`} />
              ))}
            </span>
            <span className={`truncate ${criterion.mustHave && rating === 0 ? "font-medium text-red-600" : ""}`}>
              {criterion.name}
              <span className="sr-only">: {rating} of 3</span>
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function Insight({ result }: { result: CandidateResult }) {
  const missing = result.gaps
    .filter((g) => g.startsWith("Missing must-have"))
    .map((g) => g.replace("Missing must-have: ", ""));
  if (result.knockedOut) {
    const phrase = missing.length === 1 ? "is a must-have" : "are must-haves";
    return (
      <p className="callout callout-bad">
        <strong>Why not:</strong> {missing.join(", ")} {phrase} and no supporting evidence was found in the
        resume.
      </p>
    );
  }
  if (result.gaps.length === 0) return null;
  return (
    <p className="callout callout-warn">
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
      className={`btn btn-sm ${active ? "btn-primary" : "btn-secondary"}`}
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
      className={`card lift ${
        decision === "rejected" ? "opacity-60" : ""
      }`}
    >
      <div className="flex flex-wrap items-start gap-4 p-4">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-soft text-sm font-semibold text-accent-strong">
          {candidate.rank}
        </div>
        <div className="min-w-0 flex-1 basis-48 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-semibold">{name}</h3>
            {result.knockedOut && <span className="chip chip-bad">Missing must-have</span>}
            {adjusted && <span className="chip chip-info">Adjusted by you</span>}
            {profile.truncated && (
              <span
                className="chip chip-warn"
                title="This resume is longer than the scorer reads, so evidence near the end may be missing."
              >
                Long resume, partly read
              </span>
            )}
          </div>
          {profile.reviewNote && (
            <p role="note" className="callout callout-warn">
              <strong>Check by hand:</strong> {profile.reviewNote}
            </p>
          )}
          {file && <p className="text-xs text-muted">{file}</p>}
          <CriterionPips rubric={rubric} result={result} />
          {profile.skills.length > 0 && (
            <p className="truncate text-xs text-muted">{profile.skills.slice(0, 8).join(" · ")}</p>
          )}
        </div>
        <div className="flex shrink-0 flex-col items-start gap-3 sm:items-end">
          <ScoreRing
            value={result.totalScore}
            label={`Score for ${name}`}
            tone={toneFor(result.totalScore, result.knockedOut)}
          />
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
      <div className="border-t border-line px-4 py-2">
        <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="btn-link">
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

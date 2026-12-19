"use client";

import type { Criterion } from "@/lib/schemas";
import { Icon } from "./Icons";

interface Props {
  criterion: Criterion;
  canRemove: boolean;
  onChange: (patch: Partial<Omit<Criterion, "id">>) => void;
  onRemove: () => void;
}

export function CriterionRow({ criterion, canRemove, onChange, onRemove }: Props) {
  return (
    <li className="card space-y-3 p-4 sm:p-5">
      <input
        aria-label="Criterion name"
        className="field font-medium"
        value={criterion.name}
        onChange={(e) => onChange({ name: e.target.value })}
      />
      <textarea
        aria-label="Criterion description"
        rows={2}
        className="field field-sizing-content min-h-[4.5rem] resize-none"
        value={criterion.description}
        onChange={(e) => onChange({ description: e.target.value })}
      />
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
        <label className="flex min-w-56 flex-1 items-center gap-3">
          <span className="w-16 shrink-0 text-muted">Weight</span>
          <input
            type="range"
            min={0}
            max={10}
            step={1}
            value={criterion.weight}
            onChange={(e) => onChange({ weight: Number(e.target.value) })}
            className="flex-1"
          />
          <span className="w-8 shrink-0 rounded-md bg-surface-muted py-0.5 text-center font-semibold tabular-nums">
            {criterion.weight}
          </span>
        </label>
        <label
          className={`flex cursor-pointer items-center gap-2 rounded-full border px-3.5 py-1.5 font-medium transition ${
            criterion.mustHave ? "border-accent bg-accent-soft text-accent-strong" : "border-line text-muted hover:bg-surface-muted"
          }`}
        >
          <input
            type="checkbox"
            checked={criterion.mustHave}
            onChange={(e) => onChange({ mustHave: e.target.checked })}
          />
          Must-have
        </label>
        <button
          type="button"
          onClick={onRemove}
          disabled={!canRemove}
          aria-label={`Remove ${criterion.name}`}
          title={canRemove ? "Remove criterion" : "A rubric needs at least one criterion"}
          className="btn-icon btn-icon-danger -mr-1 ml-auto"
        >
          <Icon name="trash" className="h-[18px] w-[18px]" />
        </button>
      </div>
    </li>
  );
}

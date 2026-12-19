"use client";

import type { Criterion } from "@/lib/schemas";

interface Props {
  criterion: Criterion;
  canRemove: boolean;
  onChange: (patch: Partial<Omit<Criterion, "id">>) => void;
  onRemove: () => void;
}

export function CriterionRow({ criterion, canRemove, onChange, onRemove }: Props) {
  return (
    <li className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800">
      <div className="flex items-start gap-3">
        <div className="flex-1 space-y-2">
          <input
            aria-label="Criterion name"
            className="w-full rounded border border-zinc-300 bg-transparent px-2 py-1 font-medium dark:border-zinc-700"
            value={criterion.name}
            onChange={(e) => onChange({ name: e.target.value })}
          />
          <textarea
            aria-label="Criterion description"
            rows={2}
            className="w-full rounded border border-zinc-300 bg-transparent px-2 py-1 text-sm dark:border-zinc-700"
            value={criterion.description}
            onChange={(e) => onChange({ description: e.target.value })}
          />
        </div>
        <button
          type="button"
          onClick={onRemove}
          disabled={!canRemove}
          className="text-sm text-red-600 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Remove
        </button>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-4 text-sm">
        <label className="flex flex-1 items-center gap-3">
          <span className="w-24">Weight: {criterion.weight}</span>
          <input
            type="range"
            min={0}
            max={10}
            step={1}
            value={criterion.weight}
            onChange={(e) => onChange({ weight: Number(e.target.value) })}
            className="flex-1"
          />
        </label>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={criterion.mustHave}
            onChange={(e) => onChange({ mustHave: e.target.checked })}
          />
          Must-have
        </label>
      </div>
    </li>
  );
}

"use client";

import {
  addCriterion,
  removeCriterion,
  updateCriterion,
  validateRubric,
} from "@/lib/rubric/edit";
import type { Rubric } from "@/lib/schemas";
import { CriterionRow } from "./CriterionRow";

interface Props {
  rubric: Rubric;
  onChange: (rubric: Rubric) => void;
  onConfirm: () => void;
  confirmed: boolean;
}

const NEW_CRITERION = { name: "New criterion", description: "Describe what to look for.", weight: 5, mustHave: false };

export function RubricEditor({ rubric, onChange, onConfirm, confirmed }: Props) {
  const problems = validateRubric(rubric);
  return (
    <section className="space-y-4">
      <label className="block text-sm font-medium">
        Role title
        <input
          className="mt-1 w-full rounded border border-zinc-300 bg-transparent px-2 py-1 dark:border-zinc-700"
          value={rubric.roleTitle}
          onChange={(e) => onChange({ ...rubric, roleTitle: e.target.value })}
        />
      </label>
      <ul className="space-y-3">
        {rubric.criteria.map((criterion) => (
          <CriterionRow
            key={criterion.id}
            criterion={criterion}
            canRemove={rubric.criteria.length > 1}
            onChange={(patch) => onChange(updateCriterion(rubric, criterion.id, patch))}
            onRemove={() => onChange(removeCriterion(rubric, criterion.id))}
          />
        ))}
      </ul>
      <button
        type="button"
        onClick={() => onChange(addCriterion(rubric, NEW_CRITERION))}
        className="text-sm font-medium underline"
      >
        + Add criterion
      </button>
      {problems.length > 0 && (
        <ul role="alert" className="text-sm text-red-600">
          {problems.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      )}
      <button
        type="button"
        onClick={onConfirm}
        disabled={problems.length > 0}
        className="rounded-full bg-foreground px-5 py-2 text-background disabled:opacity-40"
      >
        {confirmed ? "Rubric confirmed ✓" : "Confirm rubric"}
      </button>
    </section>
  );
}

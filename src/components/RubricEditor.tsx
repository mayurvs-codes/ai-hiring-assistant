"use client";

import {
  addCriterion,
  removeCriterion,
  updateCriterion,
  validateRubric,
} from "@/lib/rubric/edit";
import type { Rubric } from "@/lib/schemas";
import { CriterionRow } from "./CriterionRow";
import { Icon } from "./Icons";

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
          className="field mt-1"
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
      {problems.length > 0 && (
        <ul role="alert" className="callout callout-bad space-y-0.5">
          {problems.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
        <button
          type="button"
          onClick={() => onChange(addCriterion(rubric, NEW_CRITERION))}
          className="btn btn-secondary btn-sm"
        >
          <Icon name="plus" />
          Add criterion
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={problems.length > 0}
          className="btn btn-primary"
        >
          {confirmed && <Icon name="check" />}
          {confirmed ? "Rubric confirmed" : "Confirm rubric"}
        </button>
      </div>
    </section>
  );
}

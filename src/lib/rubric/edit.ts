import type { Criterion, Rubric } from "../schemas";

const MIN_WEIGHT = 0;
const MAX_WEIGHT = 10;

const clampWeight = (w: number) => Math.min(MAX_WEIGHT, Math.max(MIN_WEIGHT, w));

/** All editing helpers are pure: they return a new rubric and never mutate the input. */
export function updateCriterion(
  rubric: Rubric,
  id: string,
  patch: Partial<Omit<Criterion, "id">>,
): Rubric {
  return {
    ...rubric,
    criteria: rubric.criteria.map((c) =>
      c.id === id
        ? {
            ...c,
            ...patch,
            weight: patch.weight === undefined ? c.weight : clampWeight(patch.weight),
          }
        : c,
    ),
  };
}

function nextId(rubric: Rubric): string {
  const used = new Set(rubric.criteria.map((c) => c.id));
  let n = rubric.criteria.length + 1;
  while (used.has(`c${n}`)) n += 1;
  return `c${n}`;
}

export function addCriterion(rubric: Rubric, criterion: Omit<Criterion, "id">): Rubric {
  const added: Criterion = {
    ...criterion,
    id: nextId(rubric),
    weight: clampWeight(criterion.weight),
  };
  return { ...rubric, criteria: [...rubric.criteria, added] };
}

/** A rubric must keep at least one criterion, so removing the last one is a no-op. */
export function removeCriterion(rubric: Rubric, id: string): Rubric {
  if (rubric.criteria.length <= 1) return rubric;
  return { ...rubric, criteria: rubric.criteria.filter((c) => c.id !== id) };
}

/** Human-readable problems that should block confirming the rubric. */
export function validateRubric(rubric: Rubric): string[] {
  const problems: string[] = [];
  if (rubric.roleTitle.trim() === "") problems.push("The role needs a title.");
  if (rubric.criteria.some((c) => c.name.trim() === "")) {
    problems.push("Every criterion needs a name.");
  }
  if (!rubric.criteria.some((c) => c.weight > 0)) {
    problems.push("At least one criterion needs a weight above 0.");
  }
  return problems;
}

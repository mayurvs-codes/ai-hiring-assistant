import type { Criterion } from "../schemas";
import { parseScorePrompt } from "../scoring/score-prompt";
import type { LlmRequest } from "./types";

/**
 * Offline stand-in for the scoring model: keyword overlap between each criterion and
 * the resume's lines. Deterministic and only quotes real lines, but far less capable
 * than a real model. Used when no API key is configured.
 */

const STOP_WORDS = new Set([
  "with", "that", "this", "have", "has", "from", "into", "and", "the", "for", "are", "you", "our",
  "will", "strong", "years", "year", "experience", "background", "building", "build", "work",
  "working", "works", "using", "use", "ability", "skills", "skill", "hands-on", "level", "good",
  "well", "across", "their", "such", "other", "more", "least", "plus", "including", "related",
  "proven", "excellent", "knowledge", "understanding", "who", "ships", "shipped", "ship",
]);

const MIN_LINE_CHARS = 15;
const MAX_COMMAS_IN_PROSE_LINE = 5;
const MAX_SKILLS = 20;
const MAX_RATING = 3;

function stem(word: string): string {
  const base = word.length > 3 && word.endsWith("s") ? word.slice(0, -1) : word;
  return base.slice(0, 5);
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function keywordsOf(criterion: Criterion): RegExp[] {
  const tokens =
    `${criterion.name} ${criterion.description}`.toLowerCase().match(/[a-z][a-z+.#-]*/g) ?? [];
  const stems = new Set(tokens.filter((t) => t.length >= 3 && !STOP_WORDS.has(t)).map(stem));
  return [...stems].map((s) => new RegExp(`\\b${escapeRegExp(s)}`, "i"));
}

/** Lines that read like experience, not headers, contact lines or keyword dumps. */
function proseLines(text: string): string[] {
  return text
    .split("\n")
    .map((line) => line.trim().replace(/^[-\u2022*]\s+/, ""))
    .filter(
      (line) =>
        line.length >= MIN_LINE_CHARS &&
        !line.includes("@") &&
        (line.match(/,/g)?.length ?? 0) <= MAX_COMMAS_IN_PROSE_LINE,
    );
}

function skillsOf(text: string): string[] {
  const lines = text.split("\n").map((l) => l.trim());
  const headingAt = lines.findIndex((l) => /^skills?:?$/i.test(l));
  const inline = lines.find((l) => /^skills?:\s*\S/i.test(l));
  const raw =
    headingAt !== -1
      ? lines.slice(headingAt + 1).find((l) => l.length > 0)
      : inline?.replace(/^skills?:\s*/i, "");
  return (raw ?? "")
    .split(/[,;|]/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
    .slice(0, MAX_SKILLS);
}

function scoreCriterion(criterion: Criterion, lines: string[]) {
  const keywords = keywordsOf(criterion);
  let best = { line: "", hits: 0 };
  for (const line of lines) {
    const hits = keywords.filter((k) => k.test(line)).length;
    if (hits > best.hits) best = { line, hits };
  }
  const found = best.hits > 0;
  return {
    criterionId: criterion.id,
    rating: Math.min(MAX_RATING, best.hits),
    evidence: found ? [best.line] : [],
    rationale: found
      ? `Best matching line mentions ${best.hits} relevant term(s).`
      : "No relevant evidence found in the resume text.",
  };
}

export function mockScoreReply(request: LlmRequest): string {
  const parsed = parseScorePrompt(request.prompt);
  if (!parsed) throw new Error("Mock mode could not read the scoring prompt.");

  const lines = proseLines(parsed.resume);
  return JSON.stringify({
    profile: { skills: skillsOf(parsed.resume), totalYearsExperience: null, roles: [], education: [] },
    scores: parsed.rubric.criteria.map((c) => scoreCriterion(c, lines)),
  });
}

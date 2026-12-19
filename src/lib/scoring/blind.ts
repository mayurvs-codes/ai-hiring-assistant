const HEADING_WORDS = new Set([
  "resume",
  "curriculum vitae",
  "profile",
  "summary",
  "experience",
  "skills",
  "education",
  "projects",
  "objective",
]);

const NAME_WORD = /^[\p{L}][\p{L}'.-]*$/u;
const MIN_PHONE_DIGITS = 9;

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
const LINK = /https?:\/\/\S+|www\.\S+|(?:linkedin|github)\.com\/\S+/gi;
const PHONE = /\+?\d[\d\s().-]{7,}\d/g;
const DEMOGRAPHIC_LINE =
  /^[ \t]*(?:date of birth|dob|age|gender|sex|nationality|marital status|religion|pronouns?|photo)\b.*$/gim;

function firstContentLineIndex(lines: readonly string[]): number {
  return lines.findIndex((line) => line.trim().length > 0);
}

/** The first line, if it plausibly is a person's name (2-4 words, letters only, not a heading). */
export function guessCandidateName(text: string): string | null {
  const lines = text.split("\n");
  const index = firstContentLineIndex(lines);
  if (index === -1) return null;
  const line = lines[index].trim();
  const words = line.split(/\s+/);
  const looksLikeName =
    words.length >= 2 &&
    words.length <= 4 &&
    line.length <= 40 &&
    words.every((w) => NAME_WORD.test(w)) &&
    !HEADING_WORDS.has(line.toLowerCase());
  return looksLikeName ? line : null;
}

/**
 * Strip identity and demographic signals before the model sees the resume.
 * It reduces, but cannot guarantee removal of, every signal (e.g. a name inside free text).
 */
export function redactForBlindMode(text: string): string {
  const name = guessCandidateName(text);
  const lines = text.split("\n");
  if (name !== null) lines[firstContentLineIndex(lines)] = "[Candidate]";

  return lines
    .join("\n")
    .replace(DEMOGRAPHIC_LINE, "")
    .replace(EMAIL, "[email]")
    .replace(LINK, "[link]")
    .replace(PHONE, (match) =>
      match.replace(/\D/g, "").length >= MIN_PHONE_DIGITS ? "[phone]" : match,
    )
    .replace(/\n{3,}/g, "\n\n");
}

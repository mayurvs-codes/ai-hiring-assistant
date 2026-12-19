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

/** A name is only expected near the top, so only the first few non-empty lines are considered. */
const NAME_SEARCH_LINES = 5;
const NAME_LABEL = /^name\s*[:\-]\s*/i;
/** Text after one of these separators is a title or credential, not part of the name. */
const TRAILING_DETAIL = /\s*[,|\u00B7\u2013\u2014\u2022(].*$/;

function nameFromLine(rawLine: string): string | null {
  const line = rawLine.trim().replace(NAME_LABEL, "").replace(TRAILING_DETAIL, "").trim();
  const words = line.split(/\s+/);
  const looksLikeName =
    words.length >= 2 &&
    words.length <= 4 &&
    line.length <= 40 &&
    words.every((w) => NAME_WORD.test(w)) &&
    !HEADING_WORDS.has(line.toLowerCase());
  return looksLikeName ? line : null;
}

/** The candidate's name, if one of the first few lines plausibly is it (2-4 words, letters only). */
export function guessCandidateName(text: string): string | null {
  const lines = text.split("\n").filter((l) => l.trim().length > 0);
  for (const line of lines.slice(0, NAME_SEARCH_LINES)) {
    const name = nameFromLine(line);
    if (name !== null) return name;
  }
  return null;
}

const escapeRegExp = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Strip identity and demographic signals before the model sees the resume.
 * It reduces, but cannot guarantee removal of, every signal (e.g. a name written differently).
 */
export function redactForBlindMode(text: string): string {
  const name = guessCandidateName(text);
  const named =
    name === null
      ? text
      : text.replace(new RegExp(escapeRegExp(name).replace(/\s+/g, "\\s+"), "gi"), "[Candidate]");

  return named
    .replace(DEMOGRAPHIC_LINE, "")
    .replace(EMAIL, "[email]")
    .replace(LINK, "[link]")
    .replace(PHONE, (match) =>
      match.replace(/\D/g, "").length >= MIN_PHONE_DIGITS ? "[phone]" : match,
    )
    .replace(/\n{3,}/g, "\n\n");
}

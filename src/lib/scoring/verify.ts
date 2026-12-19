import type { Evidence } from "../schemas";

/** Quotes shorter than this carry no real information, so they never count as evidence. */
const MIN_QUOTE_CHARS = 6;
const ELLIPSIS = /\.{3}|\u2026/;

/** Make text comparable: lowercase, plain quotes/dashes, no bullets, single spaces. */
export function normalizeForMatch(input: string): string {
  return input
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/^\s*[-\u2022*\u00B7]\s+/gm, "")
    .replace(/\s+/g, " ")
    .trim();
}

function stripWrappingQuotes(s: string): string {
  return s.replace(/^["']+|["']+$/g, "").trim();
}

/** True only if every non-empty segment of the quote appears verbatim (after normalising) in the text. */
export function isQuoteInText(quote: string, text: string): boolean {
  const haystack = normalizeForMatch(text);
  const segments = quote
    .split(ELLIPSIS)
    .map((part) => stripWrappingQuotes(normalizeForMatch(part)))
    .filter((part) => part.length > 0);
  if (segments.length === 0) return false;
  return segments.every((part) => part.length >= MIN_QUOTE_CHARS && haystack.includes(part));
}

/** Attach a verified flag to each quote. Blank quotes are dropped. Returns new objects. */
export function verifyEvidence(quotes: readonly string[], text: string): Evidence[] {
  return quotes
    .map((q) => q.trim())
    .filter((q) => q.length > 0)
    .map((quote) => ({ quote, verified: isQuoteInText(quote, text) }));
}

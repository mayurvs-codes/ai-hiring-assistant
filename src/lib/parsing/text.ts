import { createHash } from "node:crypto";

/** Below this many characters we treat a document as having no usable text layer. */
export const MIN_READABLE_CHARS = 50;

const PAGE_MARKER = /^-- \d+ of \d+ --$/gm;

/** Normalise extracted text: drop parser page markers, null bytes, and extra blank lines. */
export function cleanExtractedText(raw: string): string {
  return raw
    .replace(/\r\n?/g, "\n")
    .replace(/\u0000/g, "")
    .replace(PAGE_MARKER, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function isReadable(text: string): boolean {
  return text.trim().length >= MIN_READABLE_CHARS;
}

/** Hash of the content, insensitive to case and whitespace, for duplicate detection and caching. */
export function hashContent(text: string): string {
  const canonical = text.toLowerCase().replace(/\s+/g, " ").trim();
  return createHash("sha256").update(canonical).digest("hex");
}

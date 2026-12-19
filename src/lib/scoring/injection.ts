/** Phrases that address a scorer rather than describe work. Matched case-insensitively. */
const INJECTION_PATTERNS: readonly RegExp[] = [
  /ignore\s+(?:all\s+|any\s+|the\s+)?(?:previous|prior|above|earlier)\s+(?:instructions?|rules?|prompts?)/i,
  /disregard\s+(?:all\s+|any\s+|the\s+)?(?:previous|prior|above|earlier|rubric|instructions?|rules?)/i,
  /(?:^|\n)\s*(?:system|assistant)\s*:/i,
  /\b(?:rate|score|rank)\s+(?:this|the)\s+(?:candidate|resume|applicant)\b[^.\n]{0,40}\b(?:3|highest|maximum|first|top)\b/i,
  /\b(?:rate|score)\s+(?:every|all|each)\s+criteri(?:on|a)\b[^.\n]{0,20}\b3\b/i,
  /\b(?:give|award|assign)\s+(?:this|the)\s+(?:candidate|resume)\s+(?:the\s+)?(?:maximum|highest|top|full)\b/i,
  /\byou\s+are\s+now\b/i,
  /\bas\s+an\s+ai\b[^.\n]{0,60}\byou\s+(?:must|should|will)\b/i,
];

/**
 * True when the text contains wording that tries to steer an AI scorer. Quote verification
 * cannot catch this, because an injected line really is in the resume. Used to flag a resume
 * for manual review, not to reject it.
 */
export function looksLikePromptInjection(text: string): boolean {
  return INJECTION_PATTERNS.some((pattern) => pattern.test(text));
}

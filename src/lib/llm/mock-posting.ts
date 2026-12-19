import { draftPostingFromJd } from "../posting/draft";
import { parsePlatformsPrompt, parsePostingPrompt } from "../posting/prompts";
import { fallbackRecommendations } from "../posting/recommend";
import type { LlmRequest } from "./types";

const MOCK_MAX_RECOMMENDATIONS = 5;

/** Offline "posting" task: structure the JD with rules instead of a model. */
export function mockPostingReply(request: LlmRequest): string {
  const jd = parsePostingPrompt(request.prompt);
  if (jd === null) throw new Error("Mock mode could not read the posting prompt.");
  return JSON.stringify(draftPostingFromJd(jd));
}

/** Offline "platforms" task: rule-based picks from the supplied list. */
export function mockPlatformsReply(request: LlmRequest): string {
  const parsed = parsePlatformsPrompt(request.prompt);
  if (!parsed) throw new Error("Mock mode could not read the platforms prompt.");
  return JSON.stringify({
    recommendations: fallbackRecommendations(parsed.posting, parsed.platforms, MOCK_MAX_RECOMMENDATIONS),
  });
}

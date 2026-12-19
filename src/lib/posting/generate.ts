import { z } from "zod";
import { generateStructured, LlmOutputError } from "../llm/structured";
import type { LlmClient } from "../llm/types";
import { validateJobDescription } from "../rubric/extract";
import { platformRecommendationSchema, postingSchema, type PlatformRecommendation, type Posting } from "../schemas";
import { PLATFORMS, type Platform } from "./platforms";
import {
  buildPlatformsPrompt,
  buildPostingPrompt,
  PLATFORMS_SYSTEM_PROMPT,
  POSTING_SYSTEM_PROMPT,
} from "./prompts";
import { fallbackRecommendations, resolveRecommendations } from "./recommend";

export const MAX_RECOMMENDATIONS = 5;

const platformsReplySchema = z.object({ recommendations: z.array(platformRecommendationSchema) });

export interface PostingResult {
  readonly posting: Posting;
  readonly recommendations: { platform: Platform; rationale: string }[];
}

/** Ask the model for recommendations; on unusable output, fall back to rule-based picks. */
async function pickPlatforms(
  client: LlmClient,
  posting: Posting,
  platforms: readonly Platform[],
): Promise<PlatformRecommendation[]> {
  let picks: PlatformRecommendation[] = [];
  try {
    const reply = await generateStructured(client, {
      task: "platforms",
      system: PLATFORMS_SYSTEM_PROMPT,
      prompt: buildPlatformsPrompt(posting, platforms),
      schema: platformsReplySchema,
    });
    picks = resolveRecommendations(reply.recommendations, platforms, MAX_RECOMMENDATIONS);
  } catch (error) {
    if (!(error instanceof LlmOutputError)) throw error;
  }
  return picks.length > 0 ? picks : fallbackRecommendations(posting, platforms, MAX_RECOMMENDATIONS);
}

/** Turn a job description into a publishable posting plus recommended boards from the curated list. */
export async function generatePosting(
  client: LlmClient,
  jobDescription: string,
  platforms: readonly Platform[] = PLATFORMS,
): Promise<PostingResult> {
  const jd = validateJobDescription(jobDescription);
  const posting = await generateStructured(client, {
    task: "posting",
    system: POSTING_SYSTEM_PROMPT,
    prompt: buildPostingPrompt(jd),
    schema: postingSchema,
  });

  const byId = new Map(platforms.map((p) => [p.id, p]));
  const picks = await pickPlatforms(client, posting, platforms);
  return {
    posting,
    recommendations: picks.map((p) => ({ platform: byId.get(p.platformId)!, rationale: p.rationale })),
  };
}

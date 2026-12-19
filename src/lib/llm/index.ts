import type { AppConfig } from "../env";
import { createAnthropicClient } from "./anthropic";
import { createMockClient } from "./mock";
import { createOpenAiCompatibleClient } from "./openai-compatible";
import type { LlmClient } from "./types";

/** Gemini's OpenAI-compatible endpoint. */
const GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/openai";

/** Real API when a key is configured and mock mode is off; canned replies otherwise. */
export function createLlmClient(config: AppConfig): LlmClient {
  if (config.mockMode || !config.apiKey) return createMockClient();
  if (config.provider === "gemini") {
    return createOpenAiCompatibleClient({ baseUrl: GEMINI_BASE_URL, apiKey: config.apiKey, model: config.model });
  }
  return createAnthropicClient(config.apiKey, config.model);
}

export type { LlmClient, LlmRequest, LlmTask } from "./types";

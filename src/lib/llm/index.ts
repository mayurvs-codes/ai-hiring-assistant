import type { AppConfig } from "../env";
import { createAnthropicClient } from "./anthropic";
import { createMockClient } from "./mock";
import type { LlmClient } from "./types";

/** Real API when a key is configured and mock mode is off; canned replies otherwise. */
export function createLlmClient(config: AppConfig): LlmClient {
  if (config.mockMode || !config.apiKey) return createMockClient();
  return createAnthropicClient(config.apiKey, config.model);
}

export type { LlmClient, LlmRequest, LlmTask } from "./types";

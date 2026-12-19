import Anthropic from "@anthropic-ai/sdk";
import type { LlmClient } from "./types";

const MAX_OUTPUT_TOKENS = 4096;

export function createAnthropicClient(apiKey: string, model: string): LlmClient {
  const sdk = new Anthropic({ apiKey });
  return {
    async complete({ system, prompt }) {
      const message = await sdk.messages.create({
        model,
        max_tokens: MAX_OUTPUT_TOKENS,
        system,
        messages: [{ role: "user", content: prompt }],
      });
      return message.content
        .map((block) => (block.type === "text" ? block.text : ""))
        .join("");
    },
  };
}

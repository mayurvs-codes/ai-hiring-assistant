import type { LlmClient } from "./types";

type FetchLike = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;

export interface OpenAiCompatibleOptions {
  readonly baseUrl: string;
  readonly apiKey: string;
  readonly model: string;
  readonly fetchImpl?: FetchLike;
  /** Pause between retries. Injectable so tests do not wait. */
  readonly sleep?: (ms: number) => Promise<void>;
}

/** Total tries per request: the first plus three retries. */
const MAX_ATTEMPTS = 4;
const BASE_DELAY_MS = 1000;
const MAX_RETRY_AFTER_MS = 15_000;

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
const isRetryableStatus = (status: number) => status === 429 || status >= 500;

/** Marks failures worth another try (rate limits, server errors, dropped connections, empty replies). */
class RetryableError extends Error {}

/** Room for a long structured answer, plus any hidden reasoning some models spend tokens on. */
const MAX_OUTPUT_TOKENS = 8192;
const REQUEST_TIMEOUT_MS = 90_000;

interface ChatReply {
  choices?: { message?: { content?: unknown } }[];
}

/**
 * Client for any "OpenAI-compatible" chat endpoint (Gemini, Groq, OpenRouter, OpenAI).
 * Errors carry only the status code, never the response body or the key.
 */
export function createOpenAiCompatibleClient(options: OpenAiCompatibleOptions): LlmClient {
  const doFetch: FetchLike = options.fetchImpl ?? ((input, init) => fetch(input, init));
  const url = `${options.baseUrl.replace(/\/+$/, "")}/chat/completions`;

  const sleep = options.sleep ?? defaultSleep;

  async function attempt(system: string, prompt: string): Promise<string> {
    let res: Response;
    try {
      res = await doFetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${options.apiKey}`,
        },
        body: JSON.stringify({
          model: options.model,
          max_tokens: MAX_OUTPUT_TOKENS,
          temperature: 0,
          messages: [
            { role: "system", content: system },
            { role: "user", content: prompt },
          ],
        }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch {
      throw new RetryableError("Could not reach the model.");
    }
    if (!res.ok) {
      const message = `Model request failed with status ${res.status}.`;
      if (isRetryableStatus(res.status)) throw new RetryableError(message);
      throw new Error(message);
    }

    let reply: ChatReply;
    try {
      reply = (await res.json()) as ChatReply;
    } catch {
      throw new Error("Model response was unreadable.");
    }
    const content = reply.choices?.[0]?.message?.content;
    if (typeof content !== "string" || content.trim() === "") {
      throw new RetryableError("Model response was empty.");
    }
    return content;
  }

  return {
    async complete({ system, prompt }) {
      for (let tries = 1; ; tries++) {
        try {
          return await attempt(system, prompt);
        } catch (error) {
          if (!(error instanceof RetryableError) || tries >= MAX_ATTEMPTS) throw error;
          await sleep(Math.min(BASE_DELAY_MS * 2 ** (tries - 1), MAX_RETRY_AFTER_MS));
        }
      }
    },
  };
}

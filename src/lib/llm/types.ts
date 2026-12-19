/** Each task has its own canned response in mock mode. */
export type LlmTask = "rubric" | "extract" | "score" | "posting" | "platforms";

export interface LlmRequest {
  readonly task: LlmTask;
  readonly system: string;
  readonly prompt: string;
}

/** Minimal text-in, text-out contract so the real API and the mock are interchangeable. */
export interface LlmClient {
  complete(request: LlmRequest): Promise<string>;
}

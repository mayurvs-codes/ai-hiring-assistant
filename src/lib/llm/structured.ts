import type { z } from "zod";
import type { LlmClient, LlmTask } from "./types";

/** The model's reply could not be turned into the expected shape, even after one retry. */
export class LlmOutputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "LlmOutputError";
  }
}

interface StructuredRequest<T> {
  readonly task: LlmTask;
  readonly system: string;
  readonly prompt: string;
  readonly schema: z.ZodType<T>;
}

/** Pull a JSON object out of a reply that may be fenced or wrapped in prose. */
function extractJson(raw: string): unknown {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fenced ? fenced[1] : raw;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end <= start) throw new Error("no JSON object found in reply");
  return JSON.parse(candidate.slice(start, end + 1));
}

function describeProblem<T>(raw: string, schema: z.ZodType<T>): { value?: T; problem?: string } {
  let json: unknown;
  try {
    json = extractJson(raw);
  } catch {
    return { problem: "the reply was not valid JSON" };
  }
  const parsed = schema.safeParse(json);
  if (parsed.success) return { value: parsed.data };
  const issues = parsed.error.issues.map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`);
  return { problem: `the JSON did not match the schema (${issues.join("; ")})` };
}

/** Ask the model for JSON, validate it, and retry once with the error fed back. */
export async function generateStructured<T>(
  client: LlmClient,
  request: StructuredRequest<T>,
): Promise<T> {
  const { task, system, prompt, schema } = request;

  const first = describeProblem(await client.complete({ task, system, prompt }), schema);
  if (first.value !== undefined) return first.value;

  const retryPrompt =
    `${prompt}\n\nYour previous reply was rejected: ${first.problem}. ` +
    `Reply again with ONLY the corrected JSON object and nothing else.`;
  const second = describeProblem(await client.complete({ task, system, prompt: retryPrompt }), schema);
  if (second.value !== undefined) return second.value;

  throw new LlmOutputError(`Model output was invalid after a retry: ${second.problem}`);
}

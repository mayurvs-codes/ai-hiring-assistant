import { createSseParser } from "../sse";
import type { Rubric } from "../schemas";
import type { AnalysisOutput, AnalysisProgress } from "../scoring/analyze";

export type FetchLike = (input: string | URL | Request, init?: RequestInit) => Promise<Response>;

export interface AnalysisResult extends AnalysisOutput {
  readonly mock: boolean;
  readonly blind: boolean;
}

export class AnalysisError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AnalysisError";
  }
}

export interface RunAnalysisOptions {
  readonly files: readonly File[];
  readonly rubric: Rubric;
  readonly blind: boolean;
  readonly onProgress?: (progress: AnalysisProgress) => void;
  readonly signal?: AbortSignal;
  readonly fetchImpl?: FetchLike;
}

const defaultFetch: FetchLike = (input, init) => fetch(input, init);
const NETWORK_MESSAGE = "Could not reach the server. Check your connection and try again.";

async function serverMessage(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as { error?: unknown };
    if (typeof body.error === "string") return body.error;
  } catch {
    // fall through to the generic message
  }
  return "The server rejected the upload.";
}

function buildForm({ files, rubric, blind }: RunAnalysisOptions): FormData {
  const form = new FormData();
  for (const file of files) form.append("files", file, file.name);
  form.append("rubric", JSON.stringify(rubric));
  form.append("blind", String(blind));
  return form;
}

/** Upload resumes and follow the server's event stream until the final result arrives. */
export async function runAnalysis(options: RunAnalysisOptions): Promise<AnalysisResult> {
  if (options.files.length === 0) throw new AnalysisError("Add at least one resume.");
  const doFetch = options.fetchImpl ?? defaultFetch;

  let res: Response;
  try {
    res = await doFetch("/api/analyze", {
      method: "POST",
      body: buildForm(options),
      signal: options.signal,
    });
  } catch {
    throw new AnalysisError(NETWORK_MESSAGE);
  }
  if (!res.ok) throw new AnalysisError(await serverMessage(res));
  if (!res.body) throw new AnalysisError("The server sent an empty response.");

  const parser = createSseParser();
  const decoder = new TextDecoder();
  const reader = res.body.getReader();
  let result: AnalysisResult | null = null;

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      for (const { event, data } of parser.feed(decoder.decode(value, { stream: true }))) {
        if (event === "progress") options.onProgress?.(data as AnalysisProgress);
        else if (event === "result") result = data as AnalysisResult;
        else if (event === "error") {
          const message = (data as { error?: unknown }).error;
          throw new AnalysisError(typeof message === "string" ? message : "Analysis failed.");
        }
      }
    }
  } catch (error) {
    if (error instanceof AnalysisError) throw error;
    throw new AnalysisError(NETWORK_MESSAGE);
  }

  if (!result) throw new AnalysisError("The analysis ended unexpectedly. Please try again.");
  return result;
}

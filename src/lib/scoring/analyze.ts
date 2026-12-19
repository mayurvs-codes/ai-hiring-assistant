import { createHash } from "node:crypto";
import { mapWithLimit } from "../concurrency";
import { LlmOutputError } from "../llm/structured";
import type { LlmClient } from "../llm/types";
import type { ParseResult, ParseStatus } from "../parsing/types";
import type { CandidateProfile, CandidateResult, Rubric } from "../schemas";
import { rankResults } from "./ranking";
import { scoreCandidate, type ScoredCandidate } from "./score";

const DEFAULT_CONCURRENCY = 5;

export type ScoreCache = Map<string, ScoredCandidate>;

export interface AnalysisProgress {
  readonly done: number;
  readonly total: number;
  readonly fileName: string;
}

export interface AnalyzeOptions {
  readonly blind: boolean;
  readonly concurrency?: number;
  readonly cache?: ScoreCache;
  /** When aborted, remaining resumes are not sent to the model. */
  readonly signal?: AbortSignal;
  readonly onProgress?: (progress: AnalysisProgress) => void;
}

export interface RankedCandidate {
  readonly rank: number;
  readonly profile: CandidateProfile;
  readonly result: CandidateResult;
}

export interface AnalysisOutput {
  readonly ranked: RankedCandidate[];
  /** Files that were never scored (duplicate, unreadable, unsupported...). */
  readonly skipped: { fileName: string; status: ParseStatus; reason: string }[];
  /** Files that were readable but whose scoring failed. */
  readonly failed: { fileName: string; reason: string }[];
}

type Attempt =
  | { ok: true; scored: ScoredCandidate }
  | { ok: false; fileName: string; reason: string };

function rubricKey(rubric: Rubric): string {
  return createHash("sha256").update(JSON.stringify(rubric)).digest("hex").slice(0, 16);
}

function failureReason(error: unknown): string {
  return error instanceof LlmOutputError
    ? "The model returned an unusable answer for this resume."
    : "Scoring failed for this resume. Please try again.";
}

/** Score every readable resume, then rank them. One failure never stops the batch. */
export async function analyzeBatch(
  client: LlmClient,
  rubric: Rubric,
  parsed: readonly ParseResult[],
  options: AnalyzeOptions,
): Promise<AnalysisOutput> {
  const readable = parsed.filter((p) => p.status === "ok" && p.text && p.contentHash);
  const skipped = parsed
    .filter((p) => p.status !== "ok")
    .map((p) => ({ fileName: p.fileName, status: p.status, reason: p.reason ?? "Skipped." }));

  const keyPrefix = `${rubricKey(rubric)}:${options.blind}:`;
  const total = readable.length;
  let done = 0;

  const attempts = await mapWithLimit(
    readable,
    options.concurrency ?? DEFAULT_CONCURRENCY,
    async (file): Promise<Attempt> => {
      const cacheKey = keyPrefix + file.contentHash;
      let outcome: Attempt;
      if (options.signal?.aborted) {
        done += 1;
        return { ok: false, fileName: file.fileName, reason: "Cancelled." };
      }
      const cached = options.cache?.get(cacheKey);
      if (cached) {
        outcome = { ok: true, scored: { ...cached, profile: { ...cached.profile, fileName: file.fileName } } };
      } else {
        try {
          const scored = await scoreCandidate(
            client,
            rubric,
            { fileName: file.fileName, text: file.text!, contentHash: file.contentHash! },
            { blind: options.blind },
          );
          options.cache?.set(cacheKey, scored);
          outcome = { ok: true, scored };
        } catch (error) {
          // Log only the error kind: full error objects can echo resume content.
          console.error("scoring failed", error instanceof Error ? error.name : "unknown error");
          outcome = { ok: false, fileName: file.fileName, reason: failureReason(error) };
        }
      }
      done += 1;
      options.onProgress?.({ done, total, fileName: file.fileName });
      return outcome;
    },
  );

  const scored = attempts.flatMap((a) => (a.ok ? [a.scored] : []));
  const failed = attempts.flatMap((a) => (a.ok ? [] : [{ fileName: a.fileName, reason: a.reason }]));

  const profileById = new Map(scored.map((s) => [s.profile.id, s.profile]));
  const ranked = rankResults(scored.map((s) => s.result)).map((result, index) => ({
    rank: index + 1,
    profile: profileById.get(result.candidateId)!,
    result,
  }));

  return { ranked, skipped, failed };
}

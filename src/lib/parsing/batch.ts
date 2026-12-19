import { parseResume } from "./parse";
import type { BatchLimits, ParseResult, UploadFile } from "./types";

/** Parse files in order, rejecting overflow past the batch cap and flagging duplicates. */
export async function parseBatch(
  files: readonly UploadFile[],
  limits: BatchLimits,
): Promise<ParseResult[]> {
  const results: ParseResult[] = [];
  const firstSeenByHash = new Map<string, string>();

  for (const [index, file] of files.entries()) {
    if (index >= limits.maxResumesPerBatch) {
      results.push({
        fileName: file.name,
        status: "over_batch_cap",
        reason: `Only the first ${limits.maxResumesPerBatch} files are processed per batch.`,
      });
      continue;
    }

    const parsed = await parseResume(file, limits);
    if (parsed.status !== "ok" || !parsed.contentHash) {
      results.push(parsed);
      continue;
    }

    const original = firstSeenByHash.get(parsed.contentHash);
    if (original) {
      results.push({
        fileName: file.name,
        status: "duplicate",
        contentHash: parsed.contentHash,
        duplicateOfFile: original,
        reason: `Same content as ${original}.`,
      });
      continue;
    }

    firstSeenByHash.set(parsed.contentHash, file.name);
    results.push(parsed);
  }
  return results;
}

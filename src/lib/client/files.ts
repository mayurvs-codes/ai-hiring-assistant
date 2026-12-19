/** Mirrors the server's default batch cap (MAX_RESUMES_PER_BATCH). The server remains the authority. */
export const MAX_FILES = 25;

const SUPPORTED = /\.(pdf|docx)$/i;
const fileKey = (f: File) => `${f.name}:${f.size}`;

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export interface AddFilesResult {
  readonly files: File[];
  /** Human-readable explanations for anything that was not added. */
  readonly notices: string[];
}

/** Merge newly chosen files into the list, skipping wrong types, repeats and anything over the cap. */
export function addFiles(
  existing: readonly File[],
  incoming: readonly File[],
  max: number = MAX_FILES,
): AddFilesResult {
  const seen = new Set(existing.map(fileKey));
  const files = [...existing];
  let unsupported = 0;
  let duplicates = 0;
  let overflow = 0;

  for (const file of incoming) {
    if (!SUPPORTED.test(file.name)) unsupported += 1;
    else if (seen.has(fileKey(file))) duplicates += 1;
    else if (files.length >= max) overflow += 1;
    else {
      seen.add(fileKey(file));
      files.push(file);
    }
  }

  const notices: string[] = [];
  if (unsupported > 0) notices.push(`${plural(unsupported, "file")} skipped: only PDF or DOCX are supported.`);
  if (duplicates > 0) notices.push(`${plural(duplicates, "file")} already added.`);
  if (overflow > 0) notices.push(`${plural(overflow, "file")} not added: limit of ${max} per batch.`);
  return { files, notices };
}

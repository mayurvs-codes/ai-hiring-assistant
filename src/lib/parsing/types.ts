export type ParseStatus =
  | "ok"
  | "unreadable" // parsed, but no usable text layer (e.g. scanned image)
  | "corrupt" // could not be opened or is empty
  | "unsupported" // wrong file type
  | "too_large"
  | "duplicate" // same content as an earlier file in the batch
  | "over_batch_cap";

export interface ParseResult {
  readonly fileName: string;
  readonly status: ParseStatus;
  /** Present only when status is "ok". */
  readonly text?: string;
  readonly contentHash?: string;
  /** Human-readable explanation for non-ok statuses. */
  readonly reason?: string;
  /** For duplicates: the file name of the first occurrence. */
  readonly duplicateOfFile?: string;
}

export interface UploadFile {
  readonly name: string;
  readonly data: Uint8Array;
}

export interface ParseLimits {
  readonly maxFileSizeBytes: number;
}

export interface BatchLimits extends ParseLimits {
  readonly maxResumesPerBatch: number;
}

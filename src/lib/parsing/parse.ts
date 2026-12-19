import mammoth from "mammoth";
import { PDFParse } from "pdf-parse";
import { hasExpectedSignature, uncompressedZipSize, withTimeout } from "./safety";
import { cleanExtractedText, hashContent, isReadable } from "./text";
import type { ParseLimits, ParseResult, UploadFile } from "./types";

const SUPPORTED_EXTENSIONS = [".pdf", ".docx"] as const;

function extensionOf(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot === -1 ? "" : name.slice(dot).toLowerCase();
}

/** Check type and size before reading the file. Returns a failure result or null if acceptable. */
export function validateUpload(
  file: { name: string; size: number },
  limits: ParseLimits,
): ParseResult | null {
  const ext = extensionOf(file.name);
  if (!(SUPPORTED_EXTENSIONS as readonly string[]).includes(ext)) {
    return {
      fileName: file.name,
      status: "unsupported",
      reason: "Only PDF and DOCX files are supported.",
    };
  }
  if (file.size === 0) {
    return { fileName: file.name, status: "corrupt", reason: "The file is empty." };
  }
  if (file.size > limits.maxFileSizeBytes) {
    const mb = (limits.maxFileSizeBytes / (1024 * 1024)).toFixed(0);
    return { fileName: file.name, status: "too_large", reason: `File exceeds the ${mb} MB limit.` };
  }
  return null;
}

/** A resume is a few pages; anything beyond this is not read. */
const MAX_PDF_PAGES = 20;
/** Cap on what extraction may produce, so a hostile file cannot flood memory. */
const MAX_EXTRACTED_CHARS = 100_000;
/** Largest size a DOCX may claim once unzipped. */
const MAX_UNZIPPED_BYTES = 50 * 1024 * 1024;
const PARSE_TIMEOUT_MS = 20_000;

async function extractPdfText(data: Uint8Array): Promise<string> {
  // pdf-parse may transfer the buffer, so give it its own copy.
  const parser = new PDFParse({ data: data.slice() });
  try {
    const result = await parser.getText({ first: MAX_PDF_PAGES });
    return result.text;
  } finally {
    await parser.destroy();
  }
}

async function extractDocxText(data: Uint8Array): Promise<string> {
  const result = await mammoth.extractRawText({ buffer: Buffer.from(data) });
  return result.value;
}

/** Parse a single resume. Never throws: every failure becomes a typed result. */
export async function parseResume(file: UploadFile, limits: ParseLimits): Promise<ParseResult> {
  const invalid = validateUpload({ name: file.name, size: file.data.byteLength }, limits);
  if (invalid) return invalid;

  const extension = extensionOf(file.name);
  if (!hasExpectedSignature(extension, file.data)) {
    return {
      fileName: file.name,
      status: "corrupt",
      reason: "The file content does not match its extension. It may be damaged or renamed.",
    };
  }
  if (extension === ".docx") {
    const unzipped = uncompressedZipSize(file.data);
    if (unzipped === null || unzipped > MAX_UNZIPPED_BYTES) {
      return {
        fileName: file.name,
        status: unzipped === null ? "corrupt" : "too_large",
        reason:
          unzipped === null
            ? "The file could not be opened. It may be damaged."
            : "The document expands to an unreasonable size.",
      };
    }
  }

  let raw: string;
  try {
    const extraction = extension === ".pdf" ? extractPdfText(file.data) : extractDocxText(file.data);
    raw = (await withTimeout(extraction, PARSE_TIMEOUT_MS)).slice(0, MAX_EXTRACTED_CHARS);
  } catch {
    return {
      fileName: file.name,
      status: "corrupt",
      reason: "The file could not be opened. It may be damaged or password protected.",
    };
  }

  const text = cleanExtractedText(raw);
  if (!isReadable(text)) {
    return {
      fileName: file.name,
      status: "unreadable",
      reason: "No readable text found. This looks like a scanned image; OCR is not supported.",
    };
  }
  return { fileName: file.name, status: "ok", text, contentHash: hashContent(text) };
}

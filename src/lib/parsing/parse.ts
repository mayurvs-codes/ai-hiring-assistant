import mammoth from "mammoth";
import { PDFParse } from "pdf-parse";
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

async function extractPdfText(data: Uint8Array): Promise<string> {
  // pdf-parse may transfer the buffer, so give it its own copy.
  const parser = new PDFParse({ data: data.slice() });
  try {
    const result = await parser.getText();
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

  let raw: string;
  try {
    raw =
      extensionOf(file.name) === ".pdf"
        ? await extractPdfText(file.data)
        : await extractDocxText(file.data);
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

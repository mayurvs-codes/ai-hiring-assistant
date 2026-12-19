import fs from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";
import { parseResume, validateUpload } from "./parse";

const resumeDir = path.resolve(import.meta.dirname, "../../../fixtures/resumes");
const load = (name: string) => new Uint8Array(fs.readFileSync(path.join(resumeDir, name)));
const limits = { maxFileSizeBytes: 5 * 1024 * 1024 };

describe("validateUpload", () => {
  test("accepts pdf and docx within the size limit", () => {
    expect(validateUpload({ name: "a.pdf", size: 100 }, limits)).toBeNull();
    expect(validateUpload({ name: "a.DOCX", size: 100 }, limits)).toBeNull();
  });

  test("rejects unsupported extensions", () => {
    expect(validateUpload({ name: "a.exe", size: 100 }, limits)).toMatchObject({
      status: "unsupported",
    });
  });

  test("rejects files over the size limit", () => {
    expect(
      validateUpload({ name: "a.pdf", size: limits.maxFileSizeBytes + 1 }, limits),
    ).toMatchObject({ status: "too_large" });
  });

  test("rejects empty files", () => {
    expect(validateUpload({ name: "a.pdf", size: 0 }, limits)).toMatchObject({
      status: "corrupt",
    });
  });
});

describe("parseResume", () => {
  test("extracts text from a PDF", async () => {
    const result = await parseResume({ name: "01_priya_nair.pdf", data: load("01_priya_nair.pdf") }, limits);
    expect(result.status).toBe("ok");
    expect(result.text).toContain("Priya Nair");
    expect(result.text).toContain("LLM API");
    expect(result.contentHash).toBeTruthy();
  });

  test("extracts text from a DOCX", async () => {
    const result = await parseResume({ name: "03_elena_rossi.docx", data: load("03_elena_rossi.docx") }, limits);
    expect(result.status).toBe("ok");
    expect(result.text).toContain("Elena Rossi");
  });

  test("flags an image-only PDF as unreadable", async () => {
    const result = await parseResume(
      { name: "09_scanned_resume.pdf", data: load("09_scanned_resume.pdf") },
      limits,
    );
    expect(result.status).toBe("unreadable");
    expect(result.text).toBeUndefined();
  });

  test("flags corrupt bytes as corrupt without throwing", async () => {
    const result = await parseResume(
      { name: "bad.pdf", data: new TextEncoder().encode("this is not a pdf at all") },
      limits,
    );
    expect(result.status).toBe("corrupt");
  });

  test("flags corrupt DOCX bytes as corrupt without throwing", async () => {
    const result = await parseResume(
      { name: "bad.docx", data: new TextEncoder().encode("not a zip") },
      limits,
    );
    expect(result.status).toBe("corrupt");
  });

  test("rejects a file whose content does not match its extension", async () => {
    const result = await parseResume(
      { name: "renamed.pdf", data: load("03_elena_rossi.docx") },
      limits,
    );
    expect(result.status).toBe("corrupt");
  });

  test("rejects a DOCX that claims to inflate far beyond the limit", async () => {
    // Local header magic, then a central directory claiming 4 GB for one entry.
    const entry = new Uint8Array(46);
    const ev = new DataView(entry.buffer);
    ev.setUint32(0, 0x02014b50, true);
    ev.setUint32(24, 0xfffffff0, true);
    const eocd = new Uint8Array(22);
    const dv = new DataView(eocd.buffer);
    dv.setUint32(0, 0x06054b50, true);
    dv.setUint16(10, 1, true);
    dv.setUint32(12, 46, true);
    dv.setUint32(16, 4, true);
    const data = Uint8Array.from([0x50, 0x4b, 0x03, 0x04, ...entry, ...eocd]);
    const result = await parseResume({ name: "bomb.docx", data }, limits);
    expect(result.status).toBe("too_large");
  });

  test("skips parsing when validation fails", async () => {
    const result = await parseResume({ name: "x.txt", data: new Uint8Array([1, 2, 3]) }, limits);
    expect(result.status).toBe("unsupported");
  });

  test("gives the duplicate PDF the same content hash as the original", async () => {
    const a = await parseResume({ name: "01_priya_nair.pdf", data: load("01_priya_nair.pdf") }, limits);
    const b = await parseResume(
      { name: "08_priya_nair_resume_final.pdf", data: load("08_priya_nair_resume_final.pdf") },
      limits,
    );
    expect(a.contentHash).toBe(b.contentHash);
  });
});

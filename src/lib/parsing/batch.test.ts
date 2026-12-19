import fs from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";
import { parseBatch } from "./batch";

const resumeDir = path.resolve(import.meta.dirname, "../../../fixtures/resumes");
const expected = JSON.parse(
  fs.readFileSync(path.resolve(import.meta.dirname, "../../../fixtures/expected.json"), "utf8"),
) as { resumes: { file: string; readable: boolean; duplicateOf?: string }[] };

const loadAll = () =>
  expected.resumes.map((r) => ({
    name: r.file,
    data: new Uint8Array(fs.readFileSync(path.join(resumeDir, r.file))),
  }));

const config = { maxFileSizeBytes: 5 * 1024 * 1024, maxResumesPerBatch: 25 };

describe("parseBatch", () => {
  test("returns one result per file, in input order", async () => {
    const files = loadAll();
    const results = await parseBatch(files, config);
    expect(results.map((r) => r.fileName)).toEqual(files.map((f) => f.name));
  });

  test("marks the duplicate and points at the original", async () => {
    const results = await parseBatch(loadAll(), config);
    const dup = results.find((r) => r.fileName === "08_priya_nair_resume_final.pdf");
    expect(dup?.status).toBe("duplicate");
    expect(dup?.duplicateOfFile).toBe("01_priya_nair.pdf");
  });

  test("marks only the scanned file as unreadable", async () => {
    const results = await parseBatch(loadAll(), config);
    const unreadable = results.filter((r) => r.status === "unreadable").map((r) => r.fileName);
    expect(unreadable).toEqual(["09_scanned_resume.pdf"]);
  });

  test("parses the remaining files ok", async () => {
    const results = await parseBatch(loadAll(), config);
    const ok = results.filter((r) => r.status === "ok");
    expect(ok).toHaveLength(12);
  });

  test("rejects files beyond the batch cap without parsing them", async () => {
    const results = await parseBatch(loadAll(), { ...config, maxResumesPerBatch: 3 });
    expect(results.filter((r) => r.status === "over_batch_cap")).toHaveLength(11);
    expect(results.slice(0, 3).every((r) => r.status !== "over_batch_cap")).toBe(true);
  });

  test("one bad file does not stop the rest", async () => {
    const files = [
      { name: "bad.pdf", data: new TextEncoder().encode("garbage") },
      ...loadAll().slice(0, 2),
    ];
    const results = await parseBatch(files, config);
    expect(results[0].status).toBe("corrupt");
    expect(results[1].status).toBe("ok");
    expect(results[2].status).toBe("ok");
  });
});

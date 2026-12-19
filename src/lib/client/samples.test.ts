import { describe, expect, test } from "vitest";
import { loadSampleResumes } from "./samples";

function fakeFetch(manifest: unknown, failFile?: string) {
  const urls: string[] = [];
  const fetchImpl = async (input: string | URL | Request) => {
    const url = String(input);
    urls.push(url);
    if (url.endsWith("manifest.json")) return Response.json(manifest);
    if (failFile && url.endsWith(failFile)) return new Response("nope", { status: 404 });
    return new Response(new Uint8Array([1, 2, 3]));
  };
  return { fetchImpl, urls };
}

describe("loadSampleResumes", () => {
  test("downloads every file in the manifest as a File with its name", async () => {
    const { fetchImpl, urls } = fakeFetch({ files: ["a.pdf", "b.docx"] });
    const files = await loadSampleResumes(fetchImpl);
    expect(files.map((f) => f.name)).toEqual(["a.pdf", "b.docx"]);
    expect(urls).toContain("/sample-resumes/a.pdf");
    expect(files[0].size).toBe(3);
  });

  test("throws a clear error when the manifest is unavailable", async () => {
    const fetchImpl = async () => new Response("nope", { status: 404 });
    await expect(loadSampleResumes(fetchImpl)).rejects.toThrow(/sample resumes/i);
  });

  test("throws when a listed file cannot be downloaded", async () => {
    const { fetchImpl } = fakeFetch({ files: ["a.pdf", "b.pdf"] }, "b.pdf");
    await expect(loadSampleResumes(fetchImpl)).rejects.toThrow(/b\.pdf/);
  });

  test("rejects a malformed manifest", async () => {
    const { fetchImpl } = fakeFetch({ nope: true });
    await expect(loadSampleResumes(fetchImpl)).rejects.toThrow(/sample resumes/i);
  });
});

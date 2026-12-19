import type { FetchLike } from "./analyze";

const BASE = "/sample-resumes";
const LOAD_ERROR = "Could not load the sample resumes.";

const MIME_BY_EXTENSION: Record<string, string> = {
  pdf: "application/pdf",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

const defaultFetch: FetchLike = (input, init) => fetch(input, init);

async function readManifest(doFetch: FetchLike): Promise<string[]> {
  const res = await doFetch(`${BASE}/manifest.json`);
  if (!res.ok) throw new Error(LOAD_ERROR);
  const body = (await res.json()) as { files?: unknown };
  if (!Array.isArray(body.files) || !body.files.every((f) => typeof f === "string")) {
    throw new Error(LOAD_ERROR);
  }
  return body.files as string[];
}

/** Download the bundled demo resumes so the app can be tried with no files of your own. */
export async function loadSampleResumes(doFetch: FetchLike = defaultFetch): Promise<File[]> {
  const names = await readManifest(doFetch);
  return Promise.all(
    names.map(async (name) => {
      const res = await doFetch(`${BASE}/${encodeURIComponent(name)}`);
      if (!res.ok) throw new Error(`Could not download sample resume ${name}.`);
      const extension = name.split(".").pop()?.toLowerCase() ?? "";
      return new File([await res.blob()], name, { type: MIME_BY_EXTENSION[extension] ?? "" });
    }),
  );
}

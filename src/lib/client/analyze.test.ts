import { describe, expect, test } from "vitest";
import type { Rubric } from "../schemas";
import { AnalysisError, runAnalysis } from "./analyze";

const rubric: Rubric = {
  roleTitle: "Engineer",
  criteria: [{ id: "a", name: "A", description: "d", weight: 5, mustHave: false }],
};

const encoder = new TextEncoder();

function sseResponse(chunks: string[], init: ResponseInit = { status: 200 }) {
  const stream = new ReadableStream<Uint8Array>({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(encoder.encode(chunk));
      controller.close();
    },
  });
  return new Response(stream, init);
}

const file = (name: string) => new File(["pdf bytes"], name, { type: "application/pdf" });
const output = { ranked: [], skipped: [], failed: [], mock: true, blind: false };
const sse = (event: string, data: unknown) => `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;

describe("runAnalysis", () => {
  test("reports progress and resolves with the result", async () => {
    const seen: number[] = [];
    const fetchImpl = async () =>
      sseResponse([
        sse("progress", { done: 1, total: 2, fileName: "a.pdf" }),
        sse("progress", { done: 2, total: 2, fileName: "b.pdf" }),
        sse("result", output),
      ]);
    const result = await runAnalysis({
      files: [file("a.pdf"), file("b.pdf")],
      rubric,
      blind: false,
      onProgress: (p) => seen.push(p.done),
      fetchImpl,
    });
    expect(seen).toEqual([1, 2]);
    expect(result.mock).toBe(true);
  });

  test("handles events split across stream chunks", async () => {
    const whole = sse("result", output);
    const fetchImpl = async () => sseResponse([whole.slice(0, 15), whole.slice(15)]);
    const result = await runAnalysis({ files: [file("a.pdf")], rubric, blind: false, fetchImpl });
    expect(result.ranked).toEqual([]);
  });

  test("sends files, rubric and the blind flag as multipart form data", async () => {
    let body: FormData | undefined;
    const fetchImpl = async (_url: string | URL | Request, init?: RequestInit) => {
      body = init?.body as FormData;
      return sseResponse([sse("result", output)]);
    };
    await runAnalysis({ files: [file("a.pdf"), file("b.pdf")], rubric, blind: true, fetchImpl });
    expect(body?.getAll("files")).toHaveLength(2);
    expect(JSON.parse(body?.get("rubric") as string).roleTitle).toBe("Engineer");
    expect(body?.get("blind")).toBe("true");
  });

  test("throws AnalysisError with the server message on an HTTP error", async () => {
    const fetchImpl = async () => Response.json({ error: "A valid rubric is required." }, { status: 400 });
    await expect(
      runAnalysis({ files: [file("a.pdf")], rubric, blind: false, fetchImpl }),
    ).rejects.toThrow(new AnalysisError("A valid rubric is required."));
  });

  test("throws when the stream reports an error event", async () => {
    const fetchImpl = async () => sseResponse([sse("error", { error: "Analysis failed. Please try again." })]);
    await expect(
      runAnalysis({ files: [file("a.pdf")], rubric, blind: false, fetchImpl }),
    ).rejects.toThrow("Analysis failed. Please try again.");
  });

  test("throws when the stream ends without a result", async () => {
    const fetchImpl = async () => sseResponse([sse("progress", { done: 1, total: 2, fileName: "a" })]);
    await expect(
      runAnalysis({ files: [file("a.pdf")], rubric, blind: false, fetchImpl }),
    ).rejects.toThrow(/ended unexpectedly/);
  });

  test("turns a network failure into an AnalysisError", async () => {
    const fetchImpl = async () => {
      throw new TypeError("fetch failed");
    };
    await expect(
      runAnalysis({ files: [file("a.pdf")], rubric, blind: false, fetchImpl }),
    ).rejects.toBeInstanceOf(AnalysisError);
  });

  test("refuses to start with no files", async () => {
    await expect(
      runAnalysis({ files: [], rubric, blind: false, fetchImpl: async () => sseResponse([]) }),
    ).rejects.toThrow(/at least one/i);
  });
});

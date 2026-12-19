import { loadConfig } from "@/lib/env";
import { createLlmClient } from "@/lib/llm";
import { parseBatch } from "@/lib/parsing/batch";
import type { UploadFile } from "@/lib/parsing/types";
import { clientKey, createRateLimiter, tooManyRequests } from "@/lib/rate-limit";
import { rubricSchema } from "@/lib/schemas";
import { analyzeBatch, type ScoreCache } from "@/lib/scoring/analyze";
import type { ScoredCandidate } from "@/lib/scoring/score";

/** Hard ceiling on files accepted in one request, before any per-batch cap is applied. */
const MAX_FILES_PER_REQUEST = 100;

/** Reject oversized bodies before they are buffered. Slack covers multipart overhead. */
const BODY_OVERHEAD_BYTES = 1024 * 1024;

/** Scores are cached by content hash so re-running a batch does not call the model again. */
const MAX_CACHE_ENTRIES = 500;

/** A Map that evicts its oldest entry past the cap, so the shared cache cannot grow without bound. */
class BoundedCache extends Map<string, ScoredCandidate> {
  override set(key: string, value: ScoredCandidate): this {
    if (!this.has(key) && this.size >= MAX_CACHE_ENTRIES) {
      const oldest = this.keys().next().value;
      if (oldest !== undefined) this.delete(oldest);
    }
    return super.set(key, value);
  }
}
const scoreCache: ScoreCache = new BoundedCache();

const encoder = new TextEncoder();
const sse = (event: string, data: unknown) =>
  encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);

function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

function parseRubricField(value: FormDataEntryValue | null) {
  if (typeof value !== "string") return null;
  try {
    const parsed = rubricSchema.safeParse(JSON.parse(value));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export const maxDuration = 300;

/** A full batch is one request, so this is generous for people and tight for scripts. */
const limiter = createRateLimiter({ limit: 10, windowMs: 60_000 });

export async function POST(request: Request) {
  const limit = limiter.check(clientKey(request));
  if (!limit.allowed) return tooManyRequests(limit);

  let config: ReturnType<typeof loadConfig>;
  try {
    config = loadConfig();
  } catch (error) {
    console.error("invalid configuration", error instanceof Error ? error.name : "unknown error");
    return jsonError("The server is not configured correctly.", 500);
  }
  const maxBody = config.maxFileSizeBytes * config.maxResumesPerBatch + BODY_OVERHEAD_BYTES;
  if (Number(request.headers.get("content-length") ?? 0) > maxBody) {
    return jsonError("The upload is too large.", 413);
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return jsonError("Request must be multipart form data.", 400);
  }

  const rubric = parseRubricField(form.get("rubric"));
  if (!rubric) return jsonError("A valid rubric is required.", 400);

  const files = form.getAll("files").filter((v): v is File => v instanceof File);
  if (files.length === 0) return jsonError("Upload at least one resume.", 400);
  if (files.length > MAX_FILES_PER_REQUEST) {
    return jsonError(`Upload at most ${MAX_FILES_PER_REQUEST} files at a time.`, 413);
  }

  const totalBytes = files.reduce((sum, f) => sum + f.size, 0);
  if (totalBytes > config.maxFileSizeBytes * config.maxResumesPerBatch) {
    return jsonError("The upload is too large.", 413);
  }

  const blind = form.get("blind") === "true";
  const uploads: UploadFile[] = await Promise.all(
    files.map(async (f) => ({ name: f.name, data: new Uint8Array(await f.arrayBuffer()) })),
  );

  const stream = new ReadableStream({
    async start(controller) {
      try {
        const parsed = await parseBatch(uploads, config);
        const output = await analyzeBatch(createLlmClient(config), rubric, parsed, {
          blind,
          signal: request.signal,
          cache: scoreCache,
          onProgress: (progress) => controller.enqueue(sse("progress", progress)),
        });
        controller.enqueue(sse("result", { ...output, mock: config.mockMode, blind }));
      } catch (error) {
        console.error("analyze route failed", error instanceof Error ? error.name : "unknown error");
        controller.enqueue(sse("error", { error: "Analysis failed. Please try again." }));
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no",
      Connection: "keep-alive",
    },
  });
}

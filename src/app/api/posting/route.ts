import { loadConfig } from "@/lib/env";
import { createLlmClient } from "@/lib/llm";
import { LlmOutputError } from "@/lib/llm/structured";
import { generatePosting } from "@/lib/posting/generate";
import { JobDescriptionError } from "@/lib/rubric/extract";

function jsonError(message: string, status: number) {
  return Response.json({ error: message }, { status });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError("Request body must be JSON.", 400);
  }

  const jobDescription =
    typeof body === "object" && body !== null && "jobDescription" in body
      ? (body as { jobDescription: unknown }).jobDescription
      : undefined;
  if (typeof jobDescription !== "string") {
    return jsonError("jobDescription must be a string.", 400);
  }

  try {
    const config = loadConfig();
    const result = await generatePosting(createLlmClient(config), jobDescription);
    return Response.json({ ...result, mock: config.mockMode });
  } catch (error) {
    if (error instanceof JobDescriptionError) return jsonError(error.message, 400);
    if (error instanceof LlmOutputError) {
      return jsonError("The model returned an unusable answer. Please try again.", 502);
    }
    console.error("posting route failed", error);
    return jsonError("Something went wrong while writing the posting.", 500);
  }
}

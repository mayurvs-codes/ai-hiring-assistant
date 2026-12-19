import { describe, expect, test } from "vitest";
import { z } from "zod";
import { generateStructured, LlmOutputError } from "./structured";
import type { LlmClient, LlmRequest } from "./types";

const schema = z.object({ name: z.string(), count: z.number() });

/** A fake client that returns queued responses and records every request. */
function fakeClient(responses: string[]) {
  const requests: LlmRequest[] = [];
  const client: LlmClient = {
    async complete(req) {
      requests.push(req);
      const next = responses.shift();
      if (next === undefined) throw new Error("no more responses");
      return next;
    },
  };
  return { client, requests };
}

const base = { task: "rubric" as const, system: "sys", prompt: "go", schema };

describe("generateStructured", () => {
  test("parses valid JSON on the first try", async () => {
    const { client, requests } = fakeClient(['{"name":"a","count":2}']);
    const result = await generateStructured(client, base);
    expect(result).toEqual({ name: "a", count: 2 });
    expect(requests).toHaveLength(1);
  });

  test("unwraps JSON inside a markdown code fence", async () => {
    const { client } = fakeClient(['```json\n{"name":"a","count":2}\n```']);
    expect(await generateStructured(client, base)).toEqual({ name: "a", count: 2 });
  });

  test("extracts JSON surrounded by prose", async () => {
    const { client } = fakeClient(['Here you go: {"name":"a","count":2} Hope that helps.']);
    expect(await generateStructured(client, base)).toEqual({ name: "a", count: 2 });
  });

  test("retries once with error feedback when output is invalid", async () => {
    const { client, requests } = fakeClient(['{"name":"a"}', '{"name":"a","count":2}']);
    const result = await generateStructured(client, base);
    expect(result).toEqual({ name: "a", count: 2 });
    expect(requests).toHaveLength(2);
    expect(requests[1].prompt).toContain("count");
  });

  test("retries once when the output is not JSON at all", async () => {
    const { client, requests } = fakeClient(["sorry, cannot", '{"name":"a","count":2}']);
    await generateStructured(client, base);
    expect(requests).toHaveLength(2);
  });

  test("throws LlmOutputError after the retry also fails", async () => {
    const { client, requests } = fakeClient(["nope", "still nope"]);
    await expect(generateStructured(client, base)).rejects.toBeInstanceOf(LlmOutputError);
    expect(requests).toHaveLength(2);
  });

  test("does not swallow client errors", async () => {
    const client: LlmClient = {
      async complete() {
        throw new Error("network down");
      },
    };
    await expect(generateStructured(client, base)).rejects.toThrow("network down");
  });
});

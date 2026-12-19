import { describe, expect, test } from "vitest";
import { createOpenAiCompatibleClient } from "./openai-compatible";

const BASE = "https://example.test/v1";

function fakeFetch(response: { status?: number; body: unknown }) {
  const calls: { url: string; init: RequestInit }[] = [];
  const impl = async (url: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: String(url), init: init ?? {} });
    return new Response(typeof response.body === "string" ? response.body : JSON.stringify(response.body), {
      status: response.status ?? 200,
    });
  };
  return { impl, calls };
}

const ok = (content: string) => ({ body: { choices: [{ message: { content } }] } });
const request = { task: "score" as const, system: "be careful", prompt: "rate this" };

/** A fetch that plays back the given responses in order. */
function sequence(...responses: { status?: number; body: unknown }[]) {
  let i = 0;
  const impl = async () => {
    const r = responses[Math.min(i, responses.length - 1)];
    i += 1;
    return new Response(JSON.stringify(r.body), { status: r.status ?? 200 });
  };
  return { impl, calls: () => i };
}
const noWait = async () => {};

describe("retries", () => {
  const make = (impl: () => Promise<Response>) =>
    createOpenAiCompatibleClient({ baseUrl: BASE, apiKey: "k", model: "m", fetchImpl: impl, sleep: noWait });

  test("retries a rate limit and then succeeds", async () => {
    const s = sequence({ status: 429, body: {} }, ok("fine"));
    expect(await make(s.impl).complete(request)).toBe("fine");
    expect(s.calls()).toBe(2);
  });

  test("retries a server error and an empty reply", async () => {
    const s = sequence({ status: 503, body: {} }, { body: { choices: [] } }, ok("done"));
    expect(await make(s.impl).complete(request)).toBe("done");
    expect(s.calls()).toBe(3);
  });

  test("retries a dropped connection", async () => {
    let n = 0;
    const impl = async () => {
      n += 1;
      if (n === 1) throw new TypeError("fetch failed");
      return new Response(JSON.stringify(ok("back").body));
    };
    expect(await make(impl).complete(request)).toBe("back");
  });

  test("gives up after a few attempts with the last status", async () => {
    const s = sequence({ status: 429, body: {} });
    await expect(make(s.impl).complete(request)).rejects.toThrow(/429/);
    expect(s.calls()).toBe(4);
  });

  test("does not retry a client error such as a bad key", async () => {
    const s = sequence({ status: 401, body: {} });
    await expect(make(s.impl).complete(request)).rejects.toThrow(/401/);
    expect(s.calls()).toBe(1);
  });
});

describe("createOpenAiCompatibleClient", () => {
  test("returns the first choice's text", async () => {
    const { impl } = fakeFetch(ok('{"a":1}'));
    const client = createOpenAiCompatibleClient({ baseUrl: BASE, apiKey: "k", model: "m", fetchImpl: impl });
    expect(await client.complete(request)).toBe('{"a":1}');
  });

  test("posts system and user messages with bearer auth to /chat/completions", async () => {
    const { impl, calls } = fakeFetch(ok("x"));
    await createOpenAiCompatibleClient({ baseUrl: `${BASE}/`, apiKey: "secret", model: "gem", fetchImpl: impl }).complete(request);
    expect(calls[0].url).toBe(`${BASE}/chat/completions`);
    const headers = calls[0].init.headers as Record<string, string>;
    expect(headers.Authorization).toBe("Bearer secret");
    const body = JSON.parse(String(calls[0].init.body));
    expect(body.model).toBe("gem");
    expect(body.messages).toEqual([
      { role: "system", content: "be careful" },
      { role: "user", content: "rate this" },
    ]);
  });

  test("throws a message that never contains the API key", async () => {
    const { impl } = fakeFetch({ status: 401, body: { error: { message: "bad key secret-key-value" } } });
    const client = createOpenAiCompatibleClient({ baseUrl: BASE, apiKey: "secret-key-value", model: "m", fetchImpl: impl, sleep: noWait });
    const error = await client.complete(request).catch((e: Error) => e);
    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toContain("401");
    expect((error as Error).message).not.toContain("secret-key-value");
  });

  test("throws when the reply has no text", async () => {
    const { impl } = fakeFetch({ body: { choices: [] } });
    const client = createOpenAiCompatibleClient({ baseUrl: BASE, apiKey: "k", model: "m", fetchImpl: impl, sleep: noWait });
    await expect(client.complete(request)).rejects.toThrow(/empty/i);
  });

  test("throws a clear error on a non-JSON reply", async () => {
    const { impl } = fakeFetch({ body: "<html>oops</html>" });
    const client = createOpenAiCompatibleClient({ baseUrl: BASE, apiKey: "k", model: "m", fetchImpl: impl, sleep: noWait });
    await expect(client.complete(request)).rejects.toThrow(/unreadable/i);
  });
});

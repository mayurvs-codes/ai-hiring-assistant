import { describe, expect, test } from "vitest";
import { postJson } from "./http";

const respond = (body: string, status = 200) => async () => new Response(body, { status });

describe("postJson", () => {
  test("returns the parsed body on success", async () => {
    const data = await postJson<{ a: number }>("/x", { q: 1 }, respond('{"a":1}'));
    expect(data).toEqual({ a: 1 });
  });

  test("sends the body as JSON", async () => {
    let seen: RequestInit | undefined;
    await postJson("/x", { q: 1 }, async (_url, init) => {
      seen = init;
      return new Response("{}");
    });
    expect(seen?.method).toBe("POST");
    expect(seen?.body).toBe('{"q":1}');
  });

  test("throws the server's own message for a JSON error", async () => {
    await expect(postJson("/x", {}, respond('{"error":"Too long."}', 413))).rejects.toThrow("Too long.");
  });

  test("shows a friendly message for a non-JSON server error, never the parse error", async () => {
    const error = await postJson("/x", {}, respond("<html>Internal</html>", 500)).catch((e: Error) => e);
    expect((error as Error).message).not.toMatch(/token|JSON|<html>/i);
    expect((error as Error).message).toMatch(/try again/i);
  });

  test("reports a network failure plainly", async () => {
    const failing = async () => {
      throw new TypeError("fetch failed");
    };
    await expect(postJson("/x", {}, failing)).rejects.toThrow(/reach the server/i);
  });

  test("explains a rate limit", async () => {
    await expect(postJson("/x", {}, respond('{"error":"Too many requests."}', 429))).rejects.toThrow(/Too many/);
  });
});

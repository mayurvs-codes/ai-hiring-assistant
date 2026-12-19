import { describe, expect, test } from "vitest";
import { createSseParser } from "./sse";

describe("createSseParser", () => {
  test("parses a complete event", () => {
    const parser = createSseParser();
    expect(parser.feed('event: progress\ndata: {"done":1}\n\n')).toEqual([
      { event: "progress", data: { done: 1 } },
    ]);
  });

  test("buffers an event split across chunks", () => {
    const parser = createSseParser();
    expect(parser.feed('event: progress\nda')).toEqual([]);
    expect(parser.feed('ta: {"done"')).toEqual([]);
    expect(parser.feed(":2}\n\n")).toEqual([{ event: "progress", data: { done: 2 } }]);
  });

  test("returns several events from one chunk, in order", () => {
    const parser = createSseParser();
    const out = parser.feed('event: a\ndata: 1\n\nevent: b\ndata: 2\n\n');
    expect(out).toEqual([
      { event: "a", data: 1 },
      { event: "b", data: 2 },
    ]);
  });

  test("handles CRLF line endings", () => {
    const parser = createSseParser();
    expect(parser.feed('event: x\r\ndata: {"ok":true}\r\n\r\n')).toEqual([
      { event: "x", data: { ok: true } },
    ]);
  });

  test("defaults the event name to message", () => {
    const parser = createSseParser();
    expect(parser.feed('data: "hi"\n\n')).toEqual([{ event: "message", data: "hi" }]);
  });

  test("skips comments and blocks without data", () => {
    const parser = createSseParser();
    expect(parser.feed(": keep-alive\n\nevent: x\n\n")).toEqual([]);
  });

  test("skips a block whose data is not valid JSON and keeps going", () => {
    const parser = createSseParser();
    const out = parser.feed("event: bad\ndata: {oops\n\nevent: ok\ndata: 1\n\n");
    expect(out).toEqual([{ event: "ok", data: 1 }]);
  });

  test("keeps a split CRLF delimiter intact across chunks", () => {
    const parser = createSseParser();
    expect(parser.feed("event: x\r\ndata: 1\r\n\r")).toEqual([]);
    expect(parser.feed("\n")).toEqual([{ event: "x", data: 1 }]);
  });
});

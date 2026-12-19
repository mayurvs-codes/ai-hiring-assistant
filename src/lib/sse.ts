export interface SseEvent {
  readonly event: string;
  readonly data: unknown;
}

function parseBlock(block: string): SseEvent | null {
  let event = "message";
  const dataLines: string[] = [];
  for (const line of block.split("\n")) {
    if (line.startsWith(":")) continue;
    if (line.startsWith("event:")) event = line.slice(6).trim();
    else if (line.startsWith("data:")) dataLines.push(line.slice(5).replace(/^ /, ""));
  }
  if (dataLines.length === 0) return null;
  try {
    return { event, data: JSON.parse(dataLines.join("\n")) };
  } catch {
    return null; // a malformed block must not stop the stream
  }
}

/** Incremental Server-Sent Events parser: feed it decoded text chunks as they arrive. */
export function createSseParser() {
  let buffer = "";
  return {
    feed(chunk: string): SseEvent[] {
      buffer = (buffer + chunk).replace(/\r\n/g, "\n");
      const blocks = buffer.split("\n\n");
      buffer = blocks.pop() ?? "";
      return blocks.flatMap((block) => {
        const parsed = parseBlock(block);
        return parsed ? [parsed] : [];
      });
    },
  };
}

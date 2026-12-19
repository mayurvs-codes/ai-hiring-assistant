import { describe, expect, test } from "vitest";
import { loadConfig } from "./env";

describe("loadConfig", () => {
  test("falls back to mock mode when no API key is set", () => {
    const config = loadConfig({});
    expect(config.mockMode).toBe(true);
    expect(config.apiKey).toBeUndefined();
  });

  test("treats a whitespace-only key as missing", () => {
    expect(loadConfig({ ANTHROPIC_API_KEY: "   " }).mockMode).toBe(true);
  });

  test("uses live mode when a key is present and MOCK_MODE is false", () => {
    const config = loadConfig({ ANTHROPIC_API_KEY: "test-key" });
    expect(config.mockMode).toBe(false);
    expect(config.apiKey).toBe("test-key");
  });

  test("forces mock mode when MOCK_MODE=true even with a key", () => {
    const config = loadConfig({ ANTHROPIC_API_KEY: "test-key", MOCK_MODE: "true" });
    expect(config.mockMode).toBe(true);
  });

  test("applies defaults for upload caps", () => {
    const config = loadConfig({});
    expect(config.maxResumesPerBatch).toBe(25);
    expect(config.maxFileSizeBytes).toBe(5 * 1024 * 1024);
  });

  test("throws a clear error for an invalid cap", () => {
    expect(() => loadConfig({ MAX_RESUMES_PER_BATCH: "-3" })).toThrow(
      /Invalid environment configuration/,
    );
  });

  test("throws for an invalid MOCK_MODE value", () => {
    expect(() => loadConfig({ MOCK_MODE: "maybe" })).toThrow(/MOCK_MODE/);
  });
});

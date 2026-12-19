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

  test("uses Anthropic by default when only its key is set", () => {
    const config = loadConfig({ ANTHROPIC_API_KEY: "a-key" });
    expect(config.provider).toBe("anthropic");
    expect(config.model).toBe("claude-sonnet-5-5");
  });

  test("uses Gemini when only a Gemini key is set", () => {
    const config = loadConfig({ GEMINI_API_KEY: "g-key" });
    expect(config.provider).toBe("gemini");
    expect(config.apiKey).toBe("g-key");
    expect(config.mockMode).toBe(false);
    expect(config.model).toBe("gemini-3.5-flash-lite");
  });

  test("honours GEMINI_MODEL", () => {
    expect(loadConfig({ GEMINI_API_KEY: "g", GEMINI_MODEL: "gemini-2.5-pro" }).model).toBe("gemini-2.5-pro");
  });

  test("prefers Anthropic when both keys are set, unless LLM_PROVIDER says otherwise", () => {
    const both = { ANTHROPIC_API_KEY: "a", GEMINI_API_KEY: "g" };
    expect(loadConfig(both).provider).toBe("anthropic");
    const forced = loadConfig({ ...both, LLM_PROVIDER: "gemini" });
    expect(forced.provider).toBe("gemini");
    expect(forced.apiKey).toBe("g");
  });

  test("falls back to mock when the chosen provider has no key", () => {
    expect(loadConfig({ ANTHROPIC_API_KEY: "a", LLM_PROVIDER: "gemini" }).mockMode).toBe(true);
  });

  test("throws for an unknown provider", () => {
    expect(() => loadConfig({ LLM_PROVIDER: "other" })).toThrow(/LLM_PROVIDER/);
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

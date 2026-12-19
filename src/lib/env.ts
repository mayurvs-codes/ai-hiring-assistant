import { z } from "zod";

const envSchema = z.object({
  ANTHROPIC_API_KEY: z.string().optional(),
  ANTHROPIC_MODEL: z.string().default("claude-sonnet-5-5"),
  MOCK_MODE: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
  MAX_RESUMES_PER_BATCH: z.coerce.number().int().positive().default(25),
  MAX_FILE_SIZE_MB: z.coerce.number().positive().default(5),
});

export interface AppConfig {
  readonly apiKey: string | undefined;
  readonly model: string;
  readonly mockMode: boolean;
  readonly maxResumesPerBatch: number;
  readonly maxFileSizeBytes: number;
}

/** Parse and validate configuration. Pure: pass the env source explicitly. */
export function loadConfig(
  source: Record<string, string | undefined> = process.env,
): AppConfig {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `${i.path.join(".")}: ${i.message}`)
      .join("; ");
    throw new Error(`Invalid environment configuration: ${issues}`);
  }
  const env = parsed.data;
  const apiKey = env.ANTHROPIC_API_KEY?.trim() || undefined;
  return {
    apiKey,
    model: env.ANTHROPIC_MODEL,
    // No key means we cannot call the API, so fall back to mock automatically.
    mockMode: env.MOCK_MODE || !apiKey,
    maxResumesPerBatch: env.MAX_RESUMES_PER_BATCH,
    maxFileSizeBytes: Math.floor(env.MAX_FILE_SIZE_MB * 1024 * 1024),
  };
}

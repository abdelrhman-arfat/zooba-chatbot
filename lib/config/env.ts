import { z } from "zod";

const emptyToUndefined = (value: unknown): unknown =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

const optionalString = () => z.preprocess(emptyToUndefined, z.string().optional());

const serverEnvSchema = z.object({
  GEMINI_API_KEY: z.string().min(1, "GEMINI_API_KEY is required"),
  MONGODB_URI: z.url("MONGODB_URI must be a valid URL"),
  REDIS_URL: z.url("REDIS_URL must be a valid URL"),
  QDRANT_URL: z.url("QDRANT_URL must be a valid URL"),
  QDRANT_API_KEY: optionalString(),
  STORAGE_ENDPOINT: optionalString(),
  STORAGE_BUCKET: z.string().default("zooba-uploads"),
  STORAGE_LOCAL_DIR: z.string().default("./storage/uploads"),
  PUBLIC_APP_URL: z.url("PUBLIC_APP_URL must be a valid URL").default("http://localhost:3000"),
  PAYMENT_PROVIDER_SECRET: optionalString(),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export class EnvValidationError extends Error {
  readonly issues: string[];

  constructor(issues: string[]) {
    super(`Invalid server environment configuration:\n${issues.join("\n")}`);
    this.name = "EnvValidationError";
    this.issues = issues;
  }
}

let cachedEnv: ServerEnv | null = null;

function formatIssues(error: z.ZodError): string[] {
  return error.issues.map((issue) => {
    const path = issue.path.length > 0 ? issue.path.join(".") : "env";
    return `${path}: ${issue.message}`;
  });
}

/**
 * Parses and caches validated server environment variables.
 * Throws EnvValidationError if required variables are missing or invalid.
 */
export function getServerEnv(): ServerEnv {
  if (typeof window !== "undefined") {
    throw new Error("getServerEnv() must only be called on the server");
  }
  if (cachedEnv) {
    return cachedEnv;
  }

  const parsed = serverEnvSchema.safeParse(process.env);
  if (!parsed.success) {
    throw new EnvValidationError(formatIssues(parsed.error));
  }

  cachedEnv = parsed.data;
  return cachedEnv;
}

/**
 * Clears the cached environment object (intended for unit tests).
 */
export function resetServerEnvCache(): void {
  cachedEnv = null;
}

import { parseDatabaseUrl } from "./database-url";

export interface Environment {
  HOST: string;
  PORT: number;
  NODE_ENV: "development" | "test" | "production";
  ENABLE_JOURNAL_CRUD: boolean;
  DATABASE_URL?: string;
}

export function validateEnvironment(
  input: Record<string, unknown>,
): Environment {
  const host = input["HOST"] ?? "localhost";
  const port = String(input["PORT"] ?? "3000");
  const nodeEnv = input["NODE_ENV"] ?? "development";
  if (typeof host !== "string" || !host.trim()) {
    throw new Error("HOST must be a non-empty hostname or IP address");
  }
  if (!/^\d+$/.test(port) || Number(port) < 1 || Number(port) > 65535) {
    throw new Error("PORT must be an integer between 1 and 65535");
  }
  if (
    nodeEnv !== "development" &&
    nodeEnv !== "test" &&
    nodeEnv !== "production"
  ) {
    throw new Error("NODE_ENV must be development, test, or production");
  }
  const flag = input["ENABLE_JOURNAL_CRUD"] ?? "false";
  if (flag !== "true" && flag !== "false") {
    throw new Error("ENABLE_JOURNAL_CRUD must be true or false");
  }
  const enabled = flag === "true";
  if (enabled) {
    if (
      !input["NODE_ENV"] ||
      (nodeEnv !== "development" && nodeEnv !== "test")
    ) {
      throw new Error(
        "Journal CRUD requires an explicit development or test environment",
      );
    }
    if (!["localhost", "127.0.0.1", "::1"].includes(host)) {
      throw new Error("Journal CRUD requires a loopback HOST");
    }
    parseDatabaseUrl(input["DATABASE_URL"]);
  }
  return {
    HOST: host,
    PORT: Number(port),
    NODE_ENV: nodeEnv,
    ENABLE_JOURNAL_CRUD: enabled,
    ...(enabled ? { DATABASE_URL: input["DATABASE_URL"] as string } : {}),
  };
}

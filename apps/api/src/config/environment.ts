export interface Environment {
  HOST: string;
  PORT: number;
  NODE_ENV: "development" | "test" | "production";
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
  return { HOST: host, PORT: Number(port), NODE_ENV: nodeEnv };
}

import { config } from "dotenv";
import { resolve } from "node:path";
import { defineConfig } from "prisma/config";
import { parseDatabaseUrl } from "./src/config/database-url";

if (process.env["NODE_ENV"] !== "test") {
  config({ path: resolve(__dirname, ".env"), quiet: true });
}

const url =
  process.env["MIGRATION_DATABASE_URL"] || process.env["DATABASE_URL"];
if (!url) {
  throw new Error(
    "DATABASE_URL is required for database commands. Configure apps/api/.env.",
  );
}
parseDatabaseUrl(url);
const shadowDatabaseUrl = process.env["SHADOW_DATABASE_URL"] || undefined;
if (shadowDatabaseUrl) {
  const shadowDatabase = parseDatabaseUrl(shadowDatabaseUrl).pathname;
  for (const target of [url, process.env["DATABASE_URL"]]) {
    if (target && parseDatabaseUrl(target).pathname === shadowDatabase) {
      throw new Error(
        "Shadow database must be distinct from runtime and migration databases.",
      );
    }
  }
}

export default defineConfig({
  schema: resolve(__dirname, "prisma/schema.prisma"),
  migrations: { path: resolve(__dirname, "prisma/migrations") },
  datasource: { url, shadowDatabaseUrl },
});

import { config } from "dotenv";
import { resolve } from "node:path";
import { defineConfig } from "prisma/config";

config({ path: resolve(__dirname, ".env"), quiet: true });

const url = process.env["DATABASE_URL"];
if (!url) {
  throw new Error(
    "DATABASE_URL is required for database commands. Configure apps/api/.env.",
  );
}
try {
  const parsed = new URL(url);
  if (
    parsed.protocol !== "mysql:" ||
    !parsed.hostname ||
    parsed.pathname.length < 2
  ) {
    throw new Error();
  }
} catch {
  throw new Error(
    "DATABASE_URL must be a MySQL URL including a hostname and database name.",
  );
}

export default defineConfig({
  schema: resolve(__dirname, "prisma/schema.prisma"),
  datasource: { url },
});

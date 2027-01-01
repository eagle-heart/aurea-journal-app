import { randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import mariadb, { type Connection } from "mariadb";
import { ConfigService } from "@nestjs/config";
import { parseDatabaseUrl } from "../../src/config/database-url";
import {
  validateEnvironment,
  type Environment,
} from "../../src/config/environment";
import { PrismaService } from "../../src/prisma/prisma.service";

export function validateTestDatabaseUrl(
  input: unknown,
  otherUrls: unknown[] = [],
): URL {
  const url = parseDatabaseUrl(input);
  if (
    !["localhost", "127.0.0.1", "[::1]"].includes(url.hostname) ||
    !/^aurea_test(?:_[a-z0-9]+)*$/.test(decodeURIComponent(url.username)) ||
    !/^\/aurea_test_[a-z0-9_]+$/.test(url.pathname)
  ) {
    throw new Error(
      "Database tests require a loopback host, aurea_test user, and aurea_test_ database prefix.",
    );
  }
  for (const other of otherUrls) {
    if (!other) continue;
    // Conservative: identical database names are refused even on another host.
    if (parseDatabaseUrl(other).pathname === url.pathname) {
      throw new Error(
        "Test target must be distinct from runtime, migration, and shadow databases.",
      );
    }
  }
  return url;
}

export class TestDatabase {
  private readonly database = `aurea_test_${randomBytes(8).toString("hex")}`;
  private created = false;
  private admin?: Connection;
  private client?: PrismaService;
  readonly url: string;

  private constructor(target: URL) {
    const url = new URL(target);
    url.pathname = `/${this.database}`;
    this.url = url.toString();
  }

  static async create(): Promise<TestDatabase> {
    if (!process.env["TEST_DATABASE_URL"]) {
      throw new Error(
        "TEST_DATABASE_URL is required. No development database fallback is permitted.",
      );
    }
    const target = validateTestDatabaseUrl(process.env["TEST_DATABASE_URL"], [
      process.env["DATABASE_URL"],
      process.env["MIGRATION_DATABASE_URL"],
      process.env["SHADOW_DATABASE_URL"],
    ]);
    const database = new TestDatabase(target);
    let stage = "connection";
    try {
      database.admin = await mariadb.createConnection({
        host: target.hostname === "[::1]" ? "::1" : target.hostname,
        port: Number(target.port || 3306),
        user: decodeURIComponent(target.username),
        password: decodeURIComponent(target.password),
        timezone: "+00:00",
        connectTimeout: 3000,
        allowPublicKeyRetrieval: true,
      });
      stage = "server compatibility";
      const version = await database.admin.query(
        "SELECT VERSION() AS version, @@sql_mode AS mode",
      );
      if (
        !String(version[0].version).startsWith("8.4.") ||
        !/STRICT_(TRANS|ALL)_TABLES/.test(String(version[0].mode))
      ) {
        throw new Error(
          "Database tests require MySQL 8.4 with strict SQL mode.",
        );
      }
      // Identifier is generated internally, never taken from an arbitrary input URL.
      stage = "database creation";
      await database.admin.query(
        `CREATE DATABASE \`${database.database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci`,
      );
      database.created = true;
      stage = "migration deployment";
      database.migrate();
      return database;
    } catch (error) {
      await database.close();
      const code =
        error &&
        typeof error === "object" &&
        "code" in error &&
        typeof error.code === "string" &&
        /^[A-Z0-9_]+$/.test(error.code)
          ? ` (${error.code})`
          : "";
      throw new Error(
        `Test database setup failed during ${stage}${code}. Check dedicated MySQL 8.4 test credentials, privileges, and strict SQL mode.`,
      );
    }
  }

  migrate(): void {
    const result = spawnSync(
      process.execPath,
      [require.resolve("prisma/build/index.js"), "migrate", "deploy"],
      {
        cwd: resolve(__dirname, "../.."),
        encoding: "utf8",
        env: {
          ...process.env,
          NODE_ENV: "test",
          DATABASE_URL: this.url,
          MIGRATION_DATABASE_URL: this.url,
          SHADOW_DATABASE_URL: "",
        },
        timeout: 20000,
      },
    );
    // Do not dump migration stderr, which can include connection details.
    if (result.status !== 0) {
      const code =
        result.stderr?.match(/\bP\d{4}\b/)?.[0] ?? "MIGRATION_PROCESS_FAILED";
      throw Object.assign(new Error("Test database migration failed."), {
        code,
      });
    }
  }

  async prisma(): Promise<PrismaService> {
    if (!this.client) {
      this.client = new PrismaService(
        new ConfigService<Environment, true>(
          validateEnvironment({
            NODE_ENV: "test",
            ENABLE_JOURNAL_CRUD: "true",
            DATABASE_URL: this.url,
          }),
        ),
      );
      await this.client.onModuleInit();
    }
    return this.client;
  }

  async query(sql: string, values: unknown[] = []) {
    if (!this.created || !this.admin)
      throw new Error("Test database is not initialized.");
    await this.admin.query(`USE \`${this.database}\``);
    return this.admin.query(sql, values);
  }

  async clear(): Promise<void> {
    await this.query("DELETE FROM journals");
  }

  async close(): Promise<void> {
    let cleanupError: Error | undefined;
    try {
      await this.client?.onModuleDestroy();
    } catch {
      cleanupError = new Error("Test Prisma client shutdown failed.");
    }
    try {
      if (this.created && this.admin) {
        await this.admin.query(`DROP DATABASE \`${this.database}\``);
        this.created = false;
      }
    } catch {
      cleanupError = new Error(
        `Test cleanup failed; remove only the leftover database ${this.database} after checking it.`,
      );
    }
    try {
      await this.admin?.end();
    } catch {
      cleanupError ??= new Error("Test database connection shutdown failed.");
    }
    if (cleanupError) throw cleanupError;
  }
}

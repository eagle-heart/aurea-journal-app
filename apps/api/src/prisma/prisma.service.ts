import {
  Injectable,
  type OnModuleDestroy,
  type OnModuleInit,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";
import { PrismaClient } from "../../generated/prisma/client";
import type { Environment } from "../config/environment";
import { parseDatabaseUrl } from "../config/database-url";

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor(config: ConfigService<Environment, true>) {
    const url = parseDatabaseUrl(config.get("DATABASE_URL", { infer: true }));
    super({
      adapter: new PrismaMariaDb({
        host: url.hostname === "[::1]" ? "::1" : url.hostname,
        port: Number(url.port || 3306),
        user: decodeURIComponent(url.username),
        password: decodeURIComponent(url.password),
        database: url.pathname.slice(1),
        charset: "utf8mb4",
        timezone: "+00:00",
        connectionLimit: 5,
        connectTimeout: 3000,
        acquireTimeout: 5000,
        // MySQL 8.4 caching_sha2_password needs key retrieval on a fresh
        // non-TLS local connection. Never opt into this for a remote host.
        allowPublicKeyRetrieval: ["localhost", "127.0.0.1", "[::1]"].includes(
          url.hostname,
        ),
      }),
      log: [],
      errorFormat: "minimal",
    });
  }

  async onModuleInit(): Promise<void> {
    try {
      await this.$connect();
      // Prisma can initialize its adapter/pool lazily; connect alone does not
      // prove that MySQL can execute a request.
      await this.$queryRaw`SELECT 1`;
    } catch {
      await this.$disconnect().catch(() => undefined);
      throw new Error("Journal persistence could not connect.");
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}

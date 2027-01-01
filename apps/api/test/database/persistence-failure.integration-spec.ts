import { createServer } from "node:net";
import { once } from "node:events";
import { ConfigService } from "@nestjs/config";
import { PrismaService } from "../../src/prisma/prisma.service";
import { JournalsService } from "../../src/journals/journals.service";
import {
  validateEnvironment,
  type Environment,
} from "../../src/config/environment";

it("sanitizes real adapter connection failures at startup and request boundaries", async () => {
  // Reserve a loopback port that accepts then closes connections, without
  // contacting any developer MySQL installation or relying on a fixed port.
  const server = createServer((socket) => socket.destroy());
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  if (!address || typeof address === "string")
    throw new Error("Missing test port.");
  const prisma = new PrismaService(
    new ConfigService<Environment, true>(
      validateEnvironment({
        NODE_ENV: "test",
        ENABLE_JOURNAL_CRUD: "true",
        DATABASE_URL: `mysql://aurea_test:unused@127.0.0.1:${address.port}/aurea_test_unavailable`,
      }),
    ),
  );
  try {
    await expect(
      new JournalsService(prisma, () => new Date()).findAll(),
    ).rejects.toMatchObject({ status: 503 });
    await expect(prisma.onModuleInit()).rejects.toThrow(
      "Journal persistence could not connect.",
    );
  } finally {
    await prisma.onModuleDestroy();
    await new Promise<void>((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
  }
});

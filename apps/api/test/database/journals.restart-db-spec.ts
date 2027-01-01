import { spawn, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { createServer } from "node:net";
import { setTimeout as delay } from "node:timers/promises";
import { randomUUID } from "node:crypto";
import { resolve } from "node:path";
import { TestDatabase } from "./test-database";

async function unusedPort(): Promise<number> {
  const server = createServer();
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  const port = typeof address === "object" && address ? address.port : 0;
  await new Promise<void>((resolve, reject) =>
    server.close((error) => (error ? reject(error) : resolve())),
  );
  return port;
}

async function stop(child?: ChildProcess): Promise<void> {
  if (!child || child.exitCode !== null || child.signalCode !== null) return;
  const closed = once(child, "exit");
  child.kill("SIGTERM");
  const timeout = setTimeout(() => child.kill("SIGKILL"), 5000);
  try {
    await closed;
  } finally {
    clearTimeout(timeout);
  }
}

describe("Compiled API process persistence", () => {
  let database: TestDatabase;
  let child: ChildProcess | undefined;
  beforeAll(async () => {
    database = await TestDatabase.create();
  });
  afterAll(async () => {
    await stop(child);
    await database?.close();
  });

  async function start(): Promise<string> {
    const port = await unusedPort();
    child = spawn(
      process.execPath,
      [resolve(__dirname, "../../dist/src/main.js")],
      {
        stdio: "ignore",
        env: {
          ...process.env,
          NODE_ENV: "test",
          ENABLE_JOURNAL_CRUD: "true",
          DATABASE_URL: database.url,
          HOST: "127.0.0.1",
          PORT: String(port),
          TZ: "Pacific/Honolulu",
        },
      },
    );
    const base = `http://127.0.0.1:${port}/api`;
    for (let attempt = 0; attempt < 100; attempt++) {
      if (child.exitCode !== null)
        throw new Error("Compiled test API failed to start.");
      try {
        const response = await fetch(`${base}/health`);
        if (response.ok) return base;
      } catch {
        /* Wait for the loopback test process to bind. */
      }
      await delay(50);
    }
    throw new Error("Compiled test API startup timed out.");
  }

  it("retains creation, changes, and deletion across fresh processes and non-UTC TZ", async () => {
    const id = randomUUID();
    let base = await start();
    const response = await fetch(`${base}/journals`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id, name: "Restart", emoji: "👩🏽‍💻" }),
    });
    expect(response.status).toBe(201);
    const created = await response.json();
    expect(Math.abs(Date.now() - Date.parse(created.createdAt))).toBeLessThan(
      5000,
    );
    await stop(child);
    base = await start();
    expect(await (await fetch(`${base}/journals/${id}`)).json()).toEqual(
      created,
    );
    const updated = await (
      await fetch(`${base}/journals/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "Persisted" }),
      })
    ).json();
    await stop(child);
    base = await start();
    expect(await (await fetch(`${base}/journals/${id}`)).json()).toEqual(
      updated,
    );
    expect(
      (await fetch(`${base}/journals/${id}`, { method: "DELETE" })).status,
    ).toBe(204);
    await stop(child);
    base = await start();
    expect((await fetch(`${base}/journals/${id}`)).status).toBe(404);
  });
});

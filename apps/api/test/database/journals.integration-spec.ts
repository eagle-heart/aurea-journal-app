import { randomUUID } from "node:crypto";
import { TestDatabase } from "./test-database";
import { JournalsService } from "../../src/journals/journals.service";

describe("Journal persistence on real MySQL 8.4", () => {
  let database: TestDatabase;
  let service: JournalsService;
  const date = new Date("2026-12-31T10:00:00.123Z");
  beforeAll(async () => {
    database = await TestDatabase.create();
    service = new JournalsService(await database.prisma(), () => date);
  });
  beforeEach(async () => {
    await database.clear();
  });
  afterAll(async () => {
    await database?.close();
  });

  it("applies committed migrations idempotently and creates utf8mb4 constraints", async () => {
    database.migrate();
    const columns = await database.query("SHOW FULL COLUMNS FROM journals");
    expect(
      columns.find((column: { Field: string }) => column.Field === "emoji")
        .Collation,
    ).toBe("utf8mb4_0900_ai_ci");
    const indexes = await database.query("SHOW INDEX FROM journals");
    expect(
      indexes.some(
        (index: { Key_name: string }) =>
          index.Key_name === "journals_created_at_id_idx",
      ),
    ).toBe(true);
    const migrations = await database.query(
      "SELECT migration_name, finished_at FROM _prisma_migrations WHERE rolled_back_at IS NULL",
    );
    expect(migrations).toHaveLength(1);
    expect(migrations[0].finished_at).not.toBeNull();
  });

  it("creates, retrieves, updates, and deletes while preserving UUID and UTC precision", async () => {
    const id = randomUUID();
    const created = await service.create({
      id,
      name: "Diário 😀",
      emoji: "👩🏽‍💻",
    });
    expect(created).toEqual({
      id,
      name: "Diário 😀",
      emoji: "👩🏽‍💻",
      createdAt: date.toISOString(),
      updatedAt: date.toISOString(),
    });
    expect(await service.findOne(id)).toEqual(created);
    const unchanged = await service.update(id, { emoji: created.emoji });
    expect(unchanged).toEqual(created);
    const updated = await service.update(id, { name: "Changed" });
    expect(updated).toMatchObject({
      id,
      name: "Changed",
      emoji: created.emoji,
      createdAt: created.createdAt,
      updatedAt: "2026-12-31T10:00:00.124Z",
    });
    await service.delete(id);
    await service.delete(id);
    await expect(service.findOne(id)).rejects.toMatchObject({ status: 404 });
    await expect(service.update(id, { name: "Missing" })).rejects.toMatchObject(
      { status: 404 },
    );
  });

  it("orders creation descending and ID ascending without reordering edits", async () => {
    const ids = [
      "00000000-0000-4000-8000-000000000002",
      "00000000-0000-4000-8000-000000000001",
    ];
    for (const id of ids)
      await service.create({ id, name: "Same", emoji: "📓" });
    const later = new JournalsService(
      await database.prisma(),
      () => new Date(date.getTime() + 1000),
    );
    const newest = await later.create({
      id: randomUUID(),
      name: "New",
      emoji: "📓",
    });
    await later.update(ids[0], { name: "Edited" });
    expect((await service.findAll()).map((journal) => journal.id)).toEqual([
      newest.id,
      ...ids.toSorted(),
    ]);
  });

  it.each(["👨‍👩‍👧‍👦", "🇪🇸", "1️⃣", "❤️", "📓" + "\u0301".repeat(63)])(
    "persists compound emoji exactly: %s",
    async (emoji) => {
      const id = randomUUID();
      await service.create({ id, name: "😀".repeat(80), emoji });
      expect(await service.findOne(id)).toMatchObject({
        name: "😀".repeat(80),
        emoji,
      });
    },
  );

  it("enforces duplicate IDs without overwriting", async () => {
    const id = randomUUID();
    await service.create({ id, name: "Original", emoji: "📓" });
    await expect(
      service.create({ id, name: "Overwrite", emoji: "📓" }),
    ).rejects.toMatchObject({ status: 409 });
    expect((await service.findOne(id)).name).toBe("Original");
  });

  it("enforces database null and length constraints instead of truncating", async () => {
    await expect(
      database.query(
        "INSERT INTO journals (id, name, emoji, updated_at) VALUES (?, NULL, ?, NOW(3))",
        [randomUUID(), "📓"],
      ),
    ).rejects.toThrow();
    await expect(
      database.query(
        "INSERT INTO journals (id, name, emoji, updated_at) VALUES (?, ?, ?, NOW(3))",
        [randomUUID(), "a".repeat(81), "📓"],
      ),
    ).rejects.toThrow();
    await expect(
      database.query(
        "INSERT INTO journals (id, name, emoji, updated_at) VALUES (?, ?, ?, NOW(3))",
        [randomUUID(), "Name", "a".repeat(65)],
      ),
    ).rejects.toThrow();
    expect(await service.findAll()).toEqual([]);
  });

  it("preserves concurrent disjoint patches through serializable retries", async () => {
    const id = randomUUID();
    await service.create({ id, name: "Initial", emoji: "📓" });
    await Promise.all([
      service.update(id, { name: "Concurrent" }),
      service.update(id, { emoji: "🇪🇸" }),
    ]);
    expect(await service.findOne(id)).toMatchObject({
      name: "Concurrent",
      emoji: "🇪🇸",
    });
  });
});

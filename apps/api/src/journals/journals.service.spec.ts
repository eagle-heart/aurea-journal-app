import { HttpException } from "@nestjs/common";
import { Prisma } from "../../generated/prisma/client";
import type { PrismaService } from "../prisma/prisma.service";
import { JournalsService } from "./journals.service";

const id = "a9de7fea-3244-4a2f-9f63-cbd2191187bb";
const date = new Date("2026-12-31T10:00:00.123Z");
const row = { id, name: "Name", emoji: "📓", createdAt: date, updatedAt: date };
const known = (code: string) =>
  new Prisma.PrismaClientKnownRequestError("private SQL and credentials", {
    code,
    clientVersion: "7.10.1",
  });

describe("JournalsService", () => {
  const journal = {
    findMany: jest.fn(),
    findUnique: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    deleteMany: jest.fn(),
  };
  const transaction = jest.fn();
  const service = new JournalsService(
    { journal, $transaction: transaction } as unknown as PrismaService,
    () => date,
  );

  beforeEach(() => {
    jest.resetAllMocks();
    journal.findUnique.mockResolvedValue(row);
    transaction.mockImplementation(
      (callback: (tx: { journal: typeof journal }) => unknown) =>
        callback({ journal }),
    );
  });

  it("creates with exactly one timestamp and preserves the identifier", async () => {
    journal.create.mockResolvedValue(row);
    expect(
      (await service.create({ id, name: row.name, emoji: row.emoji })).id,
    ).toBe(id);
    expect(journal.create).toHaveBeenCalledWith({ data: row });
  });

  it("requests deterministic collection order", async () => {
    journal.findMany.mockResolvedValue([row]);
    expect(await service.findAll()).toHaveLength(1);
    expect(journal.findMany).toHaveBeenCalledWith({
      orderBy: [{ createdAt: "desc" }, { id: "asc" }],
    });
    expect((await service.findOne(id)).createdAt).toBe(date.toISOString());
  });

  it("preserves no-op timestamps without issuing a write", async () => {
    expect((await service.update(id, { name: row.name })).updatedAt).toBe(
      date.toISOString(),
    );
    expect(journal.update).not.toHaveBeenCalled();
  });

  it("merges a patch and advances time even with an unchanged clock", async () => {
    journal.update.mockImplementation(async ({ data }) => ({
      ...row,
      ...data,
    }));
    const updated = await service.update(id, { name: "Changed" });
    expect(updated).toMatchObject({
      id,
      name: "Changed",
      emoji: row.emoji,
      createdAt: date.toISOString(),
      updatedAt: "2026-12-31T10:00:00.124Z",
    });
    expect(transaction).toHaveBeenCalledWith(expect.any(Function), {
      isolationLevel: "Serializable",
    });
  });

  it("reports missing reads and updates", async () => {
    journal.findUnique.mockResolvedValue(null);
    await expect(service.findOne(id)).rejects.toMatchObject({ status: 404 });
    await expect(service.update(id, { name: "Changed" })).rejects.toMatchObject(
      { status: 404 },
    );
  });

  it("uses idempotent deletion", async () => {
    journal.deleteMany.mockResolvedValue({ count: 0 });
    await expect(service.delete(id)).resolves.toBeUndefined();
    expect(journal.deleteMany).toHaveBeenCalledWith({ where: { id } });
  });

  it.each([
    ["P2002", 409],
    ["P2025", 404],
    ["P1001", 503],
    ["P2024", 503],
    ["P2034", 503],
  ])("translates %s without exposing internals", async (code, status) => {
    journal.create.mockRejectedValue(known(String(code)));
    try {
      await service.create({ id, name: "Name", emoji: "📓" });
      fail("Expected failure");
    } catch (error) {
      expect((error as HttpException).getStatus()).toBe(status);
      expect(
        JSON.stringify((error as HttpException).getResponse()),
      ).not.toContain("private");
    }
  });

  it("retries write conflicts at most three times", async () => {
    transaction.mockRejectedValue(known("P2034"));
    await expect(service.update(id, { name: "Changed" })).rejects.toMatchObject(
      { status: 503 },
    );
    expect(transaction).toHaveBeenCalledTimes(3);
  });

  it("succeeds after a transient write conflict", async () => {
    transaction.mockRejectedValueOnce(known("P2034"));
    await expect(
      service.update(id, { name: row.name }),
    ).resolves.toHaveProperty("id", id);
    expect(transaction).toHaveBeenCalledTimes(2);
  });

  it("does not label unexpected constraint failures as invalid input", async () => {
    const error = known("P2000");
    journal.create.mockRejectedValue(error);
    await expect(
      service.create({ id, name: "Name", emoji: "📓" }),
    ).rejects.toBe(error);
  });

  it("maps Prisma 7 native pool failures but not unrelated adapter failures", async () => {
    const adapterError = (code: number) =>
      new Prisma.PrismaClientKnownRequestError("private driver error", {
        code: "P2039",
        clientVersion: "7.10.1",
        meta: { driverAdapterError: { cause: { code } } },
      });
    journal.findMany.mockRejectedValue(adapterError(45028));
    await expect(service.findAll()).rejects.toMatchObject({ status: 503 });
    const unknown = adapterError(99999);
    journal.findMany.mockRejectedValue(unknown);
    await expect(service.findAll()).rejects.toBe(unknown);
  });
});

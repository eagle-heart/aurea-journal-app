import { Inject, Injectable } from "@nestjs/common";
import { Prisma } from "../../generated/prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import type { CreateJournalDto } from "./dto/create-journal.dto";
import type { UpdateJournalDto } from "./dto/update-journal.dto";
import { toJournal } from "./journal-response.mapper";
import { journalError, journalNotFound } from "./journal-error";
import type { Journal } from "@aurea/domain";

export const JOURNAL_CLOCK = Symbol("JOURNAL_CLOCK");

@Injectable()
export class JournalsService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(JOURNAL_CLOCK) private readonly now: () => Date,
  ) {}

  async findAll(): Promise<Journal[]> {
    return this.persist(async () => {
      const rows = await this.prisma.journal.findMany({
        orderBy: [{ createdAt: "desc" }, { id: "asc" }],
      });
      return rows.map(toJournal);
    });
  }

  async findOne(id: string): Promise<Journal> {
    return this.persist(async () => {
      const row = await this.prisma.journal.findUnique({ where: { id } });
      if (!row) throw journalNotFound();
      return toJournal(row);
    });
  }

  async create(input: CreateJournalDto): Promise<Journal> {
    return this.persist(async () => {
      const now = this.now();
      return toJournal(
        await this.prisma.journal.create({
          data: {
            id: input.id,
            name: input.name,
            emoji: input.emoji,
            createdAt: now,
            updatedAt: now,
          },
        }),
      );
    });
  }

  async update(id: string, input: UpdateJournalDto): Promise<Journal> {
    return this.persist(async () => {
      for (let attempt = 0; ; attempt++) {
        try {
          return await this.prisma.$transaction(
            async (tx) => {
              const current = await tx.journal.findUnique({ where: { id } });
              if (!current) throw journalNotFound();
              const name = input.name ?? current.name;
              const emoji = input.emoji ?? current.emoji;
              if (name === current.name && emoji === current.emoji)
                return toJournal(current);
              const updatedAt = new Date(
                Math.max(this.now().getTime(), current.updatedAt.getTime() + 1),
              );
              return toJournal(
                await tx.journal.update({
                  where: { id },
                  data: { name, emoji, updatedAt },
                }),
              );
            },
            { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
          );
        } catch (error) {
          if (
            error instanceof Prisma.PrismaClientKnownRequestError &&
            error.code === "P2034" &&
            attempt < 2
          )
            continue;
          throw error;
        }
      }
    });
  }

  async delete(id: string): Promise<void> {
    await this.persist(async () => {
      // deleteMany preserves idempotent DELETE semantics without a read/write race.
      await this.prisma.journal.deleteMany({ where: { id } });
    });
  }

  private async persist<T>(operation: () => Promise<T>): Promise<T> {
    try {
      return await operation();
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === "P2002")
          throw journalError(
            409,
            "JOURNAL_ALREADY_EXISTS",
            "Journal already exists.",
          );
        if (error.code === "P2025") throw journalNotFound();
        if (
          [
            "P1000",
            "P1001",
            "P1002",
            "P1008",
            "P1017",
            "P2024",
            "P2034",
            "P2037",
          ].includes(error.code) ||
          this.isAdapterConnectionFailure(error)
        ) {
          throw journalError(
            503,
            "PERSISTENCE_UNAVAILABLE",
            "Journal persistence is unavailable.",
          );
        }
      }
      if (error instanceof Prisma.PrismaClientInitializationError) {
        throw journalError(
          503,
          "PERSISTENCE_UNAVAILABLE",
          "Journal persistence is unavailable.",
        );
      }
      throw error;
    }
  }

  private isAdapterConnectionFailure(
    error: Prisma.PrismaClientKnownRequestError,
  ): boolean {
    if (error.code !== "P2039") return false;
    const adapter = error.meta?.["driverAdapterError"] as
      { cause?: { code?: unknown } } | undefined;
    // Prisma 7 adapters can wrap native MySQL/MariaDB connector failures in
    // P2039. Match structured connection/pool codes, never error message text.
    return [
      1040, 1042, 1045, 1049, 1053, 1129, 1130, 1203, 2002, 2003, 2006, 2013,
      45001, 45009, 45012, 45019, 45026, 45028,
    ].includes(Number(adapter?.cause?.code));
  }
}

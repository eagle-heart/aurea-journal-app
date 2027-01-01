import type { Journal } from "@aurea/domain";
import type { Journal as JournalRecord } from "../../generated/prisma/client";

export function toJournal(record: JournalRecord): Journal {
  return {
    id: record.id,
    name: record.name,
    emoji: record.emoji,
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

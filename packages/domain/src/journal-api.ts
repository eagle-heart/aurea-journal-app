import type { Journal, JournalInput } from "./journal.js";

export type CreateJournalRequest = JournalInput & Pick<Journal, "id">;
// Runtime validation also requires at least one mutable field.
export type UpdateJournalRequest = Partial<JournalInput>;
export type JournalResponse = Journal;

export interface JournalApiError {
  statusCode: number;
  code: string;
  message: string;
  errors?: { field: string; code: string }[];
}

export function isJournalId(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value,
    )
  );
}

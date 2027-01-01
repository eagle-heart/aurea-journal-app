import { HttpException } from "@nestjs/common";
import type { JournalApiError } from "@aurea/domain";

export function journalError(
  statusCode: number,
  code: string,
  message: string,
  errors?: JournalApiError["errors"],
): HttpException {
  return new HttpException(
    { statusCode, code, message, ...(errors ? { errors } : {}) },
    statusCode,
  );
}

export function journalNotFound(): HttpException {
  return journalError(404, "JOURNAL_NOT_FOUND", "Journal not found.");
}

import { Injectable, type PipeTransform } from "@nestjs/common";
import {
  isJournalId,
  normalizeJournalName,
  validateJournalName,
  validateJournalEmoji,
  type JournalApiError,
} from "@aurea/domain";
import { journalError } from "./journal-error";
import type { CreateJournalDto } from "./dto/create-journal.dto";
import type { UpdateJournalDto } from "./dto/update-journal.dto";

function invalid(errors: JournalApiError["errors"]): never {
  throw journalError(
    400,
    "VALIDATION_FAILED",
    "Request validation failed.",
    errors,
  );
}

@Injectable()
export class JournalIdPipe implements PipeTransform<unknown, string> {
  transform(value: unknown): string {
    if (!isJournalId(value)) invalid([{ field: "id", code: "uuidV4" }]);
    return value.toLowerCase();
  }
}

export class JournalRequestPipe implements PipeTransform {
  constructor(private readonly mode: "create" | "update") {}

  transform(value: unknown): CreateJournalDto | UpdateJournalDto {
    if (!value || typeof value !== "object" || Array.isArray(value)) {
      invalid([{ field: "body", code: "objectRequired" }]);
    }
    const body = value as Record<string, unknown>;
    const allowed =
      this.mode === "create" ? ["id", "name", "emoji"] : ["name", "emoji"];
    const errors: NonNullable<JournalApiError["errors"]> = [];
    for (const field of Object.keys(body)) {
      // Do not reflect arbitrary client-controlled keys in errors.
      if (!allowed.includes(field))
        errors.push({ field: "body", code: "unexpectedField" });
    }
    const result: UpdateJournalDto & { id?: string } = {};
    if (this.mode === "create") {
      if (!isJournalId(body["id"]))
        errors.push({ field: "id", code: "uuidV4" });
      else result.id = body["id"].toLowerCase();
    }
    for (const field of ["name", "emoji"] as const) {
      if (this.mode === "update" && !Object.hasOwn(body, field)) continue;
      const input = body[field];
      if (typeof input !== "string") {
        errors.push({ field, code: "stringRequired" });
        continue;
      }
      const error =
        field === "name"
          ? validateJournalName(input)
          : validateJournalEmoji(input);
      if (error) errors.push({ field, code: error });
      else
        result[field] = field === "name" ? normalizeJournalName(input) : input;
    }
    if (this.mode === "update" && !Object.keys(body).length) {
      errors.push({ field: "body", code: "changesRequired" });
    }
    if (errors.length) invalid(errors);
    return result;
  }
}

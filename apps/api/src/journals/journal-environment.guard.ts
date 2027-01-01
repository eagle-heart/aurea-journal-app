import {
  Injectable,
  type CanActivate,
  type ExecutionContext,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { Environment } from "../config/environment";
import { journalError } from "./journal-error";

@Injectable()
export class JournalEnvironmentGuard implements CanActivate {
  constructor(private readonly config: ConfigService<Environment, true>) {}

  canActivate(context: ExecutionContext): boolean {
    if (
      !this.config.get("ENABLE_JOURNAL_CRUD", { infer: true }) ||
      !["development", "test"].includes(
        this.config.get("NODE_ENV", { infer: true }),
      ) ||
      !["localhost", "127.0.0.1", "::1"].includes(
        this.config.get("HOST", { infer: true }),
      )
    ) {
      throw journalError(404, "NOT_FOUND", "Not found.");
    }
    const request = context.switchToHttp().getRequest<{
      method: string;
      headers: Record<string, string | undefined>;
      query: Record<string, unknown>;
      body?: unknown;
    }>();
    if (Object.keys(request.query).length) {
      throw journalError(
        400,
        "VALIDATION_FAILED",
        "Query parameters are not supported.",
      );
    }
    if (["POST", "PATCH"].includes(request.method)) {
      if (
        !/^application\/json(?:\s*;|$)/i.test(
          request.headers["content-type"] ?? "",
        )
      ) {
        throw journalError(
          415,
          "UNSUPPORTED_MEDIA_TYPE",
          "Use application/json.",
        );
      }
    } else if (request.body !== undefined) {
      throw journalError(
        400,
        "VALIDATION_FAILED",
        "Request body is not supported.",
      );
    }
    return true;
  }
}

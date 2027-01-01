import type { INestApplication } from "@nestjs/common";
import type { NestExpressApplication } from "@nestjs/platform-express";
import { HttpAdapterHost } from "@nestjs/core";
import { JournalExceptionFilter } from "./journals/journal-exception.filter";

export function setupApplication(app: INestApplication): void {
  app.setGlobalPrefix("api");
  (app as NestExpressApplication).useBodyParser("json", {
    limit: "16kb",
    strict: false,
  });
  app.useGlobalFilters(new JournalExceptionFilter(app.get(HttpAdapterHost)));
  app.enableShutdownHooks();
  // No direct cross-origin native API access is enabled at this stage.
}

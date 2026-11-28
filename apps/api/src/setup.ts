import type { INestApplication } from "@nestjs/common";

export function setupApplication(app: INestApplication): void {
  app.setGlobalPrefix("api");
  app.enableShutdownHooks();
  // No direct cross-origin native API access is enabled at this stage.
}

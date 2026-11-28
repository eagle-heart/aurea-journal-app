import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { ConfigService } from "@nestjs/config";
import { AppModule } from "./app.module";
import type { Environment } from "./config/environment";
import { setupApplication } from "./setup";

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  setupApplication(app);
  const config = app.get(ConfigService<Environment, true>);
  await app.listen(
    config.get("PORT", { infer: true }),
    config.get("HOST", { infer: true }),
  );
}

void bootstrap().catch(() => {
  // Nest reports startup/validation errors; do not dump configuration or secrets.
  process.exitCode = 1;
});

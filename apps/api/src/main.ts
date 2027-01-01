import "reflect-metadata";
import { NestFactory } from "@nestjs/core";
import { ConfigService } from "@nestjs/config";
import { AppModule } from "./app.module";
import type { Environment } from "./config/environment";
import { setupApplication } from "./setup";

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule.register(), { logger: false });
  try {
    setupApplication(app);
    const config = app.get(ConfigService<Environment, true>);
    await app.listen(
      config.get("PORT", { infer: true }),
      config.get("HOST", { infer: true }),
    );
  } catch (error) {
    await app.close().catch(() => undefined);
    throw error;
  }
}

void bootstrap().catch(() => {
  console.error(
    "API startup failed. Check environment and database availability.",
  );
  process.exitCode = 1;
});

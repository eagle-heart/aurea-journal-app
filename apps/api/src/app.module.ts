import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { environmentFile } from "./config/environment-file";
import { validateEnvironment } from "./config/environment";
import { HealthController } from "./health/health.controller";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: environmentFile,
      ignoreEnvFile: process.env["NODE_ENV"] === "test",
      validate: validateEnvironment,
    }),
  ],
  controllers: [HealthController],
})
export class AppModule {}

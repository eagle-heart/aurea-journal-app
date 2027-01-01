import { Module, type DynamicModule } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import type { Environment } from "./config/environment";
import { loadEnvironment } from "./config/load-environment";
import { HealthController } from "./health/health.controller";
import { JournalsModule } from "./journals/journals.module";

@Module({})
export class AppModule {
  static register(environment: Environment = loadEnvironment()): DynamicModule {
    return {
      module: AppModule,
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          ignoreEnvFile: true,
          skipProcessEnv: true,
          validate: () => environment,
        }),
        ...(environment.ENABLE_JOURNAL_CRUD ? [JournalsModule] : []),
      ],
      controllers: [HealthController],
    };
  }
}

import { Module } from "@nestjs/common";
import { PrismaModule } from "../prisma/prisma.module";
import { JournalsController } from "./journals.controller";
import { JournalsService, JOURNAL_CLOCK } from "./journals.service";
import { JournalEnvironmentGuard } from "./journal-environment.guard";

@Module({
  imports: [PrismaModule],
  controllers: [JournalsController],
  providers: [
    JournalsService,
    JournalEnvironmentGuard,
    { provide: JOURNAL_CLOCK, useValue: () => new Date() },
  ],
})
export class JournalsModule {}

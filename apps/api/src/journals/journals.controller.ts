import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Res,
  UseGuards,
} from "@nestjs/common";
import { JournalsService } from "./journals.service";
import { JournalEnvironmentGuard } from "./journal-environment.guard";
import { JournalIdPipe, JournalRequestPipe } from "./journal-request.pipe";
import { CreateJournalDto } from "./dto/create-journal.dto";
import { UpdateJournalDto } from "./dto/update-journal.dto";

@Controller("journals")
@UseGuards(JournalEnvironmentGuard)
export class JournalsController {
  constructor(private readonly journals: JournalsService) {}

  @Get()
  findAll() {
    return this.journals.findAll();
  }

  @Get(":id")
  findOne(@Param("id", JournalIdPipe) id: string) {
    return this.journals.findOne(id);
  }

  @Post()
  async create(
    @Body(new JournalRequestPipe("create")) input: CreateJournalDto,
    @Res({ passthrough: true })
    response: { setHeader(name: string, value: string): void },
  ) {
    const journal = await this.journals.create(input);
    response.setHeader("Location", `/api/journals/${journal.id}`);
    return journal;
  }

  @Patch(":id")
  update(
    @Param("id", JournalIdPipe) id: string,
    @Body(new JournalRequestPipe("update")) input: UpdateJournalDto,
  ) {
    return this.journals.update(id, input);
  }

  @Delete(":id")
  @HttpCode(204)
  async delete(@Param("id", JournalIdPipe) id: string): Promise<void> {
    await this.journals.delete(id);
  }
}

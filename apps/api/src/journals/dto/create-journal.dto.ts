import type { CreateJournalRequest } from "@aurea/domain";

export class CreateJournalDto implements CreateJournalRequest {
  id!: string;
  name!: string;
  emoji!: string;
}

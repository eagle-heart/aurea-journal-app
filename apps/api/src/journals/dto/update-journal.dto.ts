import type { UpdateJournalRequest } from "@aurea/domain";

export class UpdateJournalDto implements UpdateJournalRequest {
  name?: string;
  emoji?: string;
}

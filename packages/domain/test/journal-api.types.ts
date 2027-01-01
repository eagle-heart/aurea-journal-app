// Compiled by the domain type-contract test; not runtime application code.
import type {
  CreateJournalRequest,
  UpdateJournalRequest,
  JournalResponse,
} from "../src/index.js";

const create: CreateJournalRequest = { id: "id", name: "Name", emoji: "📓" };
const update: UpdateJournalRequest = { emoji: "📓" };
// @ts-expect-error API timestamps are server-managed.
const invalidCreate: CreateJournalRequest = { ...create, createdAt: "now" };
// @ts-expect-error PATCH cannot update identity.
const invalidUpdate: UpdateJournalRequest = { id: "id" };
// @ts-expect-error PATCH cannot update timestamps.
const invalidTimestamp: UpdateJournalRequest = { updatedAt: "now" };
const response: JournalResponse = {
  ...create,
  createdAt: "now",
  updatedAt: "now",
};
void [update, invalidCreate, invalidUpdate, invalidTimestamp, response];

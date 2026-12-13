import test from "node:test";
import assert from "node:assert/strict";
import { validateJournalEmoji, validateJournalName } from "../dist/journal.js";

test("journal name validation trims and counts Unicode code points", () => {
  assert.equal(validateJournalName("  Diario  "), undefined);
  assert.equal(validateJournalName("😀".repeat(80)), undefined);
  assert.equal(validateJournalName("😀".repeat(81)), "tooLong");
  assert.equal(validateJournalName("  "), "required");
  assert.equal(validateJournalName("line\nbreak"), "singleLine");
});

test("emoji validation accepts compound Unicode sequences", () => {
  assert.equal(validateJournalEmoji("👩🏽‍💻"), undefined);
  assert.equal(validateJournalEmoji("🇪🇸"), undefined);
  assert.equal(validateJournalEmoji(""), "required");
  assert.equal(validateJournalEmoji("not an emoji"), "invalid");
});

import test from "node:test";
import assert from "node:assert/strict";
import {
  validateJournalEmoji,
  validateJournalName,
  JOURNAL_EMOJI_MAX_CODE_POINTS,
} from "../dist/journal.js";
import { isJournalId } from "@aurea/domain";

test("journal name validation trims and counts Unicode code points", () => {
  assert.equal(validateJournalName("  Diario  "), undefined);
  assert.equal(validateJournalName("😀".repeat(80)), undefined);
  assert.equal(validateJournalName("😀".repeat(81)), "tooLong");
  assert.equal(validateJournalName("  "), "required");
  assert.equal(validateJournalName("line\nbreak"), "singleLine");
});

test("emoji validation bounds code points without splitting compound sequences", () => {
  assert.equal(JOURNAL_EMOJI_MAX_CODE_POINTS, 64);
  for (const emoji of ["📓", "👨‍👩‍👧‍👦", "👩🏽‍💻", "🇪🇸", "1️⃣", "❤️"]) {
    assert.equal(validateJournalEmoji(emoji), undefined);
  }
  assert.equal(validateJournalEmoji("📓" + "\u0301".repeat(63)), undefined);
  assert.equal(validateJournalEmoji("📓" + "\u0301".repeat(64)), "tooLong");
  assert.equal(validateJournalEmoji("📓📓"), "invalid");
});

test("Journal IDs require UUID v4 and support canonicalization", () => {
  assert.equal(isJournalId("A9DE7FEA-3244-4A2F-9F63-CBD2191187BB"), true);
  assert.equal(isJournalId("a9de7fea-3244-1a2f-9f63-cbd2191187bb"), false);
  assert.equal(isJournalId(null), false);
});

test("emoji validation accepts compound Unicode sequences", () => {
  assert.equal(validateJournalEmoji("👩🏽‍💻"), undefined);
  assert.equal(validateJournalEmoji("🇪🇸"), undefined);
  assert.equal(validateJournalEmoji(""), "required");
  assert.equal(validateJournalEmoji("not an emoji"), "invalid");
});

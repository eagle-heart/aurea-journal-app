import test from "node:test";
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { JOURNAL_NAME_MAX_CODE_POINTS as esmLimit } from "@aurea/domain";

const require = createRequire(import.meta.url);

test("exports the domain contract to ESM and CommonJS consumers", () => {
  const commonJs = require("@aurea/domain");
  assert.equal(esmLimit, 80);
  assert.equal(commonJs.JOURNAL_NAME_MAX_CODE_POINTS, 80);
  assert.equal(commonJs.validateJournalName("Diario"), undefined);
});

import { HttpException } from "@nestjs/common";
import { JournalIdPipe, JournalRequestPipe } from "./journal-request.pipe";

const id = "a9de7fea-3244-4a2f-9f63-cbd2191187bb";
const create = new JournalRequestPipe("create");
const patch = new JournalRequestPipe("update");

describe("Journal request validation", () => {
  it("normalizes UUID case and names without changing emoji", () => {
    expect(
      create.transform({
        id: id.toUpperCase(),
        name: "  Diario  ",
        emoji: "👩🏽‍💻",
      }),
    ).toEqual({ id, name: "Diario", emoji: "👩🏽‍💻" });
    expect(new JournalIdPipe().transform(id.toUpperCase())).toBe(id);
  });

  it.each([null, [], "text", 1, {}, { name: "A" }])(
    "rejects invalid creates %j",
    (body) => {
      expect(() => create.transform(body)).toThrow(HttpException);
    },
  );

  it.each([
    {},
    null,
    [],
    "text",
    { name: null },
    { emoji: null },
    { name: " " },
    { name: "a\nb" },
    { name: "a\u200bb" },
    { name: "😀".repeat(81) },
    { emoji: "ab" },
    { emoji: "📓📓" },
    { emoji: "📓" + "\u0301".repeat(64) },
    { id },
    { createdAt: "2026-01-01" },
    { updatedAt: "2026-01-01" },
    { name: "A", unexpected: "private" },
  ])("rejects invalid PATCH %j", (body) => {
    expect(() => patch.transform(body)).toThrow(HttpException);
  });

  it("allows partial updates and Unicode code-point name boundaries", () => {
    expect(patch.transform({ name: "😀".repeat(80) })).toEqual({
      name: "😀".repeat(80),
    });
    expect(patch.transform({ emoji: "🇪🇸" })).toEqual({ emoji: "🇪🇸" });
  });

  it.each([
    "not-an-id",
    "00000000-0000-0000-0000-000000000000",
    "a9de7fea-3244-1a2f-9f63-cbd2191187bb",
  ])("rejects invalid UUID %s", (value) => {
    expect(() => new JournalIdPipe().transform(value)).toThrow(HttpException);
  });

  it("does not reflect rejected values or arbitrary field names", () => {
    try {
      patch.transform({ private_journal_name: "private content" });
    } catch (error) {
      const body = JSON.stringify((error as HttpException).getResponse());
      expect(body).not.toContain("private");
      expect(body).toContain("unexpectedField");
    }
  });
});

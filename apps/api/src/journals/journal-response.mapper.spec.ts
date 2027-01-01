import { toJournal } from "./journal-response.mapper";

it("maps only domain fields and UTC dates", () => {
  const date = new Date("2026-12-31T12:00:00.123+02:00");
  expect(
    toJournal({
      id: "id",
      name: "Name",
      emoji: "📓",
      createdAt: date,
      updatedAt: date,
    }),
  ).toEqual({
    id: "id",
    name: "Name",
    emoji: "📓",
    createdAt: "2026-12-31T10:00:00.123Z",
    updatedAt: "2026-12-31T10:00:00.123Z",
  });
});

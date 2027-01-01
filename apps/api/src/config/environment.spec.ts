import { validateEnvironment } from "./environment";

describe("environment validation", () => {
  it("defaults without any database configuration", () => {
    expect(validateEnvironment({})).toEqual({
      HOST: "localhost",
      PORT: 3000,
      NODE_ENV: "development",
      ENABLE_JOURNAL_CRUD: false,
    });
  });

  it("accepts explicit configuration", () => {
    expect(
      validateEnvironment({
        HOST: "127.0.0.1",
        PORT: "3100",
        NODE_ENV: "test",
      }),
    ).toEqual({
      HOST: "127.0.0.1",
      PORT: 3100,
      NODE_ENV: "test",
      ENABLE_JOURNAL_CRUD: false,
    });
  });

  it.each(["", "0", "-1", "65536", "3.5", "3000oops"])(
    "rejects invalid port %j",
    (PORT) => {
      expect(() => validateEnvironment({ PORT })).toThrow("PORT");
    },
  );

  it("rejects invalid hosts and environments without echoing values", () => {
    expect(() => validateEnvironment({ HOST: "" })).toThrow("HOST");
    expect(() => validateEnvironment({ NODE_ENV: "invalid" })).toThrow(
      "NODE_ENV",
    );
  });
});

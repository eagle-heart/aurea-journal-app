import { validateEnvironment } from "./environment";
import { parseDatabaseUrl } from "./database-url";

const enabled = {
  NODE_ENV: "test",
  ENABLE_JOURNAL_CRUD: "true",
  DATABASE_URL: "mysql://aurea_test:unused@127.0.0.1:3306/aurea_test_config",
};

describe("Journal configuration", () => {
  it("requires explicit opt-in and does not validate disabled database settings", () => {
    expect(
      validateEnvironment({ NODE_ENV: "production", DATABASE_URL: "invalid" })
        .ENABLE_JOURNAL_CRUD,
    ).toBe(false);
    expect(validateEnvironment(enabled).ENABLE_JOURNAL_CRUD).toBe(true);
  });

  it.each([undefined, "production", "staging"])(
    "rejects enabled environment %s",
    (NODE_ENV) => {
      expect(() => validateEnvironment({ ...enabled, NODE_ENV })).toThrow();
    },
  );

  it.each(["", "TRUE", "1", true, false])(
    "rejects non-strict flag %s",
    (ENABLE_JOURNAL_CRUD) => {
      expect(() =>
        validateEnvironment({ ...enabled, ENABLE_JOURNAL_CRUD }),
      ).toThrow();
    },
  );

  it.each(["0.0.0.0", "::", "example.com", "127.0.0.2"])(
    "rejects exposed host %s",
    (HOST) => {
      expect(() => validateEnvironment({ ...enabled, HOST })).toThrow(
        "loopback",
      );
    },
  );

  it.each(["localhost", "127.0.0.1", "::1"])(
    "allows loopback host %s",
    (HOST) => {
      expect(validateEnvironment({ ...enabled, HOST }).HOST).toBe(HOST);
    },
  );

  it.each([
    undefined,
    "",
    "postgres://user:secret@localhost/db",
    "mysql://localhost/db",
    "mysql://user:secret@localhost/",
    "mysql://user:secret@localhost/db?timezone=local",
    "mysql://user:%ZZ@localhost/db",
  ])("rejects invalid URLs without leaking values", (DATABASE_URL) => {
    expect(() => validateEnvironment({ ...enabled, DATABASE_URL })).toThrow(
      "Database configuration",
    );
    try {
      parseDatabaseUrl(DATABASE_URL);
    } catch (error) {
      expect(String(error)).not.toContain("secret");
    }
  });
});

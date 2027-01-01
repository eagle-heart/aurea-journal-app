import { validateTestDatabaseUrl } from "../../test/database/test-database";

const safe = "mysql://aurea_test:unused@127.0.0.1:3306/aurea_test_control";

describe("Destructive database test safeguards", () => {
  it("accepts explicit dedicated loopback test targets", () => {
    expect(validateTestDatabaseUrl(safe).pathname).toBe("/aurea_test_control");
  });

  it.each([
    undefined,
    "mysql://root:unused@127.0.0.1/aurea_test_control",
    "mysql://aurea_dev:unused@127.0.0.1/aurea_test_control",
    "mysql://aurea_test:unused@example.com/aurea_test_control",
    "mysql://aurea_test:unused@127.0.0.1/aurea_development",
    "mysql://aurea_test:unused@127.0.0.1/aurea_production",
    "mysql://aurea_test:unused@127.0.0.1/aurea_test_control?database=production",
  ])("rejects unsafe targets without connecting: %s", (url) => {
    expect(() => validateTestDatabaseUrl(url)).toThrow();
  });

  it("rejects a target matching another configured database", () => {
    expect(() => validateTestDatabaseUrl(safe, [safe])).toThrow("distinct");
  });
});

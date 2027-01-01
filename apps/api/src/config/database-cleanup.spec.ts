import mariadb, { type Connection } from "mariadb";
import { TestDatabase } from "../../test/database/test-database";

describe("Test database cleanup scope", () => {
  const originalEnvironment = process.env;
  const query = jest.fn();
  const end = jest.fn();
  beforeEach(() => {
    process.env = {
      TEST_DATABASE_URL:
        "mysql://aurea_test:unused@127.0.0.1/aurea_test_control",
    };
    query
      .mockReset()
      .mockResolvedValue([{ version: "8.4.13", mode: "STRICT_TRANS_TABLES" }]);
    end.mockReset().mockResolvedValue(undefined);
    jest
      .spyOn(mariadb, "createConnection")
      .mockResolvedValue({ query, end } as unknown as Connection);
    jest.spyOn(TestDatabase.prototype, "migrate").mockImplementation(() => {});
  });
  afterEach(() => {
    process.env = originalEnvironment;
    jest.restoreAllMocks();
  });

  it("drops only its own generated database after a migration failure", async () => {
    jest.spyOn(TestDatabase.prototype, "migrate").mockImplementation(() => {
      throw new Error("Synthetic migration failure");
    });
    await expect(TestDatabase.create()).rejects.toThrow("migration deployment");
    const creation = query.mock.calls.find(([sql]) =>
      sql.startsWith("CREATE DATABASE"),
    )?.[0] as string;
    const database = creation.match(/`(aurea_test_[a-f0-9]+)`/)?.[1];
    expect(database).toBeDefined();
    expect(query).toHaveBeenCalledWith(`DROP DATABASE \`${database}\``);
    expect(JSON.stringify(query.mock.calls)).not.toContain(
      "aurea_test_control",
    );
    expect(end).toHaveBeenCalled();
  });

  it("never drops anything if creation failed", async () => {
    query.mockImplementation(async (sql: string) => {
      if (sql.startsWith("CREATE DATABASE"))
        throw new Error("Synthetic denied creation");
      return [{ version: "8.4.13", mode: "STRICT_TRANS_TABLES" }];
    });
    await expect(TestDatabase.create()).rejects.toThrow("database creation");
    expect(query.mock.calls.some(([sql]) => sql.startsWith("DROP"))).toBe(
      false,
    );
    expect(end).toHaveBeenCalled();
  });

  it("reports only the exact leftover name when DROP fails and still closes the connection", async () => {
    const database = await TestDatabase.create();
    query.mockRejectedValue(new Error("private driver error"));
    await expect(database.close()).rejects.toThrow(
      /leftover database aurea_test_[a-f0-9]+/,
    );
    expect(end).toHaveBeenCalled();
    expect(
      query.mock.calls.filter(([sql]) => sql.startsWith("DROP DATABASE")),
    ).toHaveLength(1);
  });
});

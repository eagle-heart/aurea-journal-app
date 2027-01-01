describe("Prisma shadow database safety", () => {
  const originalEnvironment = process.env;
  const runtimeUrl = "mysql://runtime:unused@127.0.0.1/aurea_development";
  const migrationUrl = "mysql://migrate:unused@127.0.0.1/aurea_migrations";

  beforeEach(() => {
    process.env = {
      NODE_ENV: "test",
      DATABASE_URL: runtimeUrl,
      MIGRATION_DATABASE_URL: migrationUrl,
      SHADOW_DATABASE_URL: "mysql://migrate:unused@127.0.0.1/aurea_shadow",
    };
  });
  afterEach(() => {
    process.env = originalEnvironment;
  });

  async function loadConfig(): Promise<void> {
    await jest.isolateModulesAsync(async () => {
      await import("../../prisma.config");
    });
  }

  it.each([
    ["runtime", "mysql://migrate:unused@127.0.0.1/aurea_development"],
    ["migration", migrationUrl],
  ])("rejects a shadow target matching the %s database", async (_, shadow) => {
    process.env["SHADOW_DATABASE_URL"] = shadow;
    await expect(loadConfig()).rejects.toThrow(
      "Shadow database must be distinct from runtime and migration databases.",
    );
  });

  it("rejects a runtime collision without a migration override", async () => {
    delete process.env["MIGRATION_DATABASE_URL"];
    process.env["SHADOW_DATABASE_URL"] = runtimeUrl;
    await expect(loadConfig()).rejects.toThrow(
      "Shadow database must be distinct",
    );
  });

  it("preserves separate migration credentials with a distinct shadow target", async () => {
    await jest.isolateModulesAsync(async () => {
      const { default: configuration } = await import("../../prisma.config");
      expect(configuration.datasource).toEqual({
        url: migrationUrl,
        shadowDatabaseUrl: process.env["SHADOW_DATABASE_URL"],
      });
    });
  });

  it("allows migration-only configuration without a runtime URL", async () => {
    delete process.env["DATABASE_URL"];
    await expect(loadConfig()).resolves.toBeUndefined();
  });

  it("allows configuration without a shadow database", async () => {
    delete process.env["SHADOW_DATABASE_URL"];
    await expect(loadConfig()).resolves.toBeUndefined();
  });
});

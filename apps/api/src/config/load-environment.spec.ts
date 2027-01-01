import { config } from "dotenv";
import { environmentFile } from "./environment-file";
import { loadEnvironment } from "./load-environment";

jest.mock("dotenv", () => ({ config: jest.fn() }));

describe("Environment loading", () => {
  const originalEnvironment = process.env;
  beforeEach(() => {
    process.env = {};
    jest.clearAllMocks();
  });
  afterEach(() => {
    process.env = originalEnvironment;
  });

  it("loads the explicit API file without overriding exported variables", () => {
    process.env["NODE_ENV"] = "development";
    process.env["PORT"] = "3100";
    expect(loadEnvironment().PORT).toBe(3100);
    expect(config).toHaveBeenCalledWith({ path: environmentFile, quiet: true });
    expect(environmentFile).toMatch(/apps\/api\/\.env$/);
  });

  it("does not read local files during tests", () => {
    process.env["NODE_ENV"] = "test";
    expect(loadEnvironment().ENABLE_JOURNAL_CRUD).toBe(false);
    expect(config).not.toHaveBeenCalled();
  });

  it("does not let the implicit development default authorize Journal CRUD", () => {
    process.env["ENABLE_JOURNAL_CRUD"] = "true";
    expect(() => loadEnvironment()).toThrow("explicit");
  });
});

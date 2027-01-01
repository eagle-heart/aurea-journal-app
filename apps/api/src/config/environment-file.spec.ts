import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runInNewContext } from "node:vm";
import { config } from "dotenv";
import { ModuleKind, transpileModule } from "typescript";

describe("API environment file location", () => {
  const compiled = transpileModule(
    readFileSync(join(__dirname, "environment-file.ts"), "utf8"),
    { compilerOptions: { module: ModuleKind.CommonJS } },
  ).outputText;
  let directory: string;

  beforeEach(() => {
    directory = mkdtempSync(join(tmpdir(), "aurea-environment-"));
    writeFileSync(
      join(directory, ".env"),
      "NODE_ENV=development\nENABLE_JOURNAL_CRUD=true\nPORT=3101\n",
    );
  });
  afterEach(() => {
    rmSync(directory, { recursive: true, force: true });
  });

  it.each(["src/config", "dist/src/config"])(
    "loads the API-root file from %s without overriding exported settings",
    (configDirectory) => {
      const exports = { environmentFile: "" };
      runInNewContext(compiled, {
        exports,
        require,
        __dirname: join(directory, configDirectory),
      });
      expect(exports.environmentFile).toBe(join(directory, ".env"));

      const environment = { PORT: "3200" } as Record<string, string>;
      const result = config({
        path: exports.environmentFile,
        processEnv: environment,
        quiet: true,
      });
      expect(result.error).toBeUndefined();
      expect(environment).toEqual({
        NODE_ENV: "development",
        ENABLE_JOURNAL_CRUD: "true",
        PORT: "3200",
      });
    },
  );
});

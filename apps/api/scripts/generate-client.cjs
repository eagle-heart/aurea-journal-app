const { spawnSync } = require("node:child_process");
const { resolve } = require("node:path");

// Generation never reads .env and never contacts a database.
const placeholder =
  "mysql://aurea_generate:unused@127.0.0.1:3306/aurea_generate";
const result = spawnSync(
  process.execPath,
  [require.resolve("prisma/build/index.js"), "generate"],
  {
    cwd: resolve(__dirname, ".."),
    stdio: "inherit",
    env: {
      ...process.env,
      NODE_ENV: "test",
      DATABASE_URL: placeholder,
      MIGRATION_DATABASE_URL: placeholder,
      SHADOW_DATABASE_URL: "",
    },
  },
);
process.exitCode = result.status ?? 1;

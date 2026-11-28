const { spawnSync } = require("node:child_process");

// Use Prisma's selected datasource; only a read-only constant query is executed.
const result = spawnSync(
  process.execPath,
  [require.resolve("prisma/build/index.js"), "db", "execute", "--stdin"],
  {
    cwd: require("node:path").resolve(__dirname, ".."),
    input: "SELECT 1;",
    encoding: "utf8",
  },
);
if (result.stdout) process.stdout.write(result.stdout);
if (result.stderr) process.stderr.write(result.stderr);
if (result.error)
  console.error("Could not start the Prisma database connectivity check.");
process.exitCode = result.status ?? 1;

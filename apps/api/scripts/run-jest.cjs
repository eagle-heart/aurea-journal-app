// Nest 12 is ESM-only. Jest needs VM modules on our pinned Node 24 runtime.
require("jest").run(process.argv.slice(2));

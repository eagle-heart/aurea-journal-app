import { resolve } from "node:path";

// Both src/config (ts-node) and dist/config (compiled) resolve to apps/api/.env.
export const environmentFile = resolve(__dirname, "../../.env");

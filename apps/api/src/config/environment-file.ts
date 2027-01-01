import { join, resolve } from "node:path";

// Compilation preserves src/config beneath dist; source execution has no dist.
const apiRoot = __dirname.endsWith(join("dist", "src", "config"))
  ? "../../.."
  : "../..";
export const environmentFile = resolve(__dirname, apiRoot, ".env");

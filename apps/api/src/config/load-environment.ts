import { config } from "dotenv";
import { environmentFile } from "./environment-file";
import { validateEnvironment } from "./environment";

export function loadEnvironment() {
  if (process.env["NODE_ENV"] !== "test") {
    config({ path: environmentFile, quiet: true });
  }
  return validateEnvironment(process.env);
}

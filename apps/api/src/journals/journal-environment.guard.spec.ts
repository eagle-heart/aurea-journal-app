import type { ExecutionContext } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JournalEnvironmentGuard } from "./journal-environment.guard";
import type { Environment } from "../config/environment";

it.each([
  { ENABLE_JOURNAL_CRUD: false, NODE_ENV: "test", HOST: "localhost" },
  { ENABLE_JOURNAL_CRUD: true, NODE_ENV: "production", HOST: "localhost" },
  { ENABLE_JOURNAL_CRUD: true, NODE_ENV: "test", HOST: "0.0.0.0" },
])(
  "fails closed even if the feature is accidentally registered: %j",
  (values) => {
    const guard = new JournalEnvironmentGuard(
      new ConfigService<Environment, true>(values),
    );
    expect(() => guard.canActivate({} as ExecutionContext)).toThrow(
      "Not found.",
    );
  },
);

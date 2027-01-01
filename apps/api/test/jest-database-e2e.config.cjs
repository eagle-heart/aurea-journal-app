module.exports = {
  ...require("../jest.config.cjs"),
  rootDir: "..",
  testMatch: ["<rootDir>/test/database/**/*-db-spec.ts"],
  testTimeout: 30000,
};

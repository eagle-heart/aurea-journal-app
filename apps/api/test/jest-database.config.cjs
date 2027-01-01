module.exports = {
  ...require("../jest.config.cjs"),
  rootDir: "..",
  testMatch: ["<rootDir>/test/database/**/*.integration-spec.ts"],
  testTimeout: 30000,
};

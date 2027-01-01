import type { INestApplication } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { setupApplication } from "./setup";

jest.mock("@nestjs/core", () => ({
  NestFactory: { create: jest.fn() },
}));
jest.mock("./app.module", () => ({
  AppModule: { register: jest.fn() },
}));
jest.mock("./setup", () => ({ setupApplication: jest.fn() }));

describe("API bootstrap", () => {
  const originalExitCode = process.exitCode;
  const app = {
    get: jest.fn(),
    listen: jest.fn(),
    close: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    process.exitCode = undefined;
    app.get.mockReturnValue({
      get: (key: string) => (key === "PORT" ? 3000 : "localhost"),
    });
    app.listen.mockReset().mockResolvedValue(undefined);
    app.close.mockReset().mockResolvedValue(undefined);
    jest
      .mocked(NestFactory.create)
      .mockResolvedValue(app as unknown as INestApplication);
    jest.spyOn(console, "error").mockImplementation(() => {});
  });
  afterEach(() => {
    process.exitCode = originalExitCode;
    jest.restoreAllMocks();
  });

  async function bootstrap(): Promise<void> {
    await jest.isolateModulesAsync(async () => {
      await import("./main");
      await new Promise<void>((resolve) => setImmediate(resolve));
    });
  }

  it("keeps the application open after successful startup", async () => {
    await bootstrap();
    expect(setupApplication).toHaveBeenCalledWith(app);
    expect(app.listen).toHaveBeenCalledWith(3000, "localhost");
    expect(app.close).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
    expect(process.exitCode).toBeUndefined();
  });

  it.each([false, true])(
    "closes the application after listen fails (cleanup rejects: %s)",
    async (cleanupRejects) => {
      app.listen.mockRejectedValue(new Error("private startup details"));
      if (cleanupRejects) {
        app.close.mockRejectedValue(new Error("private cleanup details"));
      }
      await bootstrap();
      expect(app.close).toHaveBeenCalledTimes(1);
      expect(console.error).toHaveBeenCalledTimes(1);
      expect(console.error).toHaveBeenCalledWith(
        "API startup failed. Check environment and database availability.",
      );
      expect(process.exitCode).toBe(1);
    },
  );
});

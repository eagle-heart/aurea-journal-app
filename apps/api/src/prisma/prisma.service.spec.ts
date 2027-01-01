import { ConfigService } from "@nestjs/config";
import { PrismaService } from "./prisma.service";
import type { Environment } from "../config/environment";

function service() {
  return new PrismaService(
    new ConfigService<Environment, true>({
      DATABASE_URL: "mysql://aurea_test:unused@127.0.0.1:3306/aurea_test_unit",
    }),
  );
}

describe("Prisma lifecycle", () => {
  it("connects on init and disconnects on shutdown", async () => {
    const prisma = service();
    const connect = jest.spyOn(prisma, "$connect").mockResolvedValue();
    const query = jest
      .spyOn(prisma, "$queryRaw")
      .mockResolvedValue([{ one: 1 }]);
    const disconnect = jest.spyOn(prisma, "$disconnect").mockResolvedValue();
    await prisma.onModuleInit();
    await prisma.onModuleDestroy();
    expect(connect).toHaveBeenCalledTimes(1);
    expect(query).toHaveBeenCalledTimes(1);
    expect(disconnect).toHaveBeenCalledTimes(1);
  });

  it("sanitizes startup connection failures", async () => {
    const prisma = service();
    jest
      .spyOn(prisma, "$connect")
      .mockRejectedValue(new Error("private password"));
    await expect(prisma.onModuleInit()).rejects.toThrow(
      "Journal persistence could not connect.",
    );
  });

  it("fails startup and closes the pool when lazy connect succeeds but SELECT 1 fails", async () => {
    const prisma = service();
    jest.spyOn(prisma, "$connect").mockResolvedValue();
    jest
      .spyOn(prisma, "$queryRaw")
      .mockRejectedValue(new Error("private connection detail"));
    const disconnect = jest.spyOn(prisma, "$disconnect").mockResolvedValue();
    await expect(prisma.onModuleInit()).rejects.toThrow(
      "Journal persistence could not connect.",
    );
    expect(disconnect).toHaveBeenCalledTimes(1);
  });
});

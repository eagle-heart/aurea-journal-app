import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { setupApplication } from "../src/setup";
import { validateEnvironment } from "../src/config/environment";

describe("HTTP liveness (no database)", () => {
  let app: INestApplication;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [AppModule.register(validateEnvironment({ NODE_ENV: "test" }))],
    }).compile();
    app = module.createNestApplication();
    setupApplication(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it("GET /api/health", async () => {
    await request(app.getHttpServer())
      .get("/api/health")
      .expect(200)
      .expect({ status: "ok" });
  });

  it("does not expose health outside the API prefix", async () => {
    await request(app.getHttpServer()).get("/health").expect(404);
  });
});

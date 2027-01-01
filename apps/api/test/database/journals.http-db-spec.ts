import { randomUUID } from "node:crypto";
import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { TestDatabase } from "./test-database";
import { AppModule } from "../../src/app.module";
import { validateEnvironment } from "../../src/config/environment";
import { setupApplication } from "../../src/setup";

describe("Journal API with real MySQL", () => {
  let database: TestDatabase;
  let app: INestApplication;
  beforeAll(async () => {
    database = await TestDatabase.create();
    const module = await Test.createTestingModule({
      imports: [
        AppModule.register(
          validateEnvironment({
            NODE_ENV: "test",
            ENABLE_JOURNAL_CRUD: "true",
            DATABASE_URL: database.url,
          }),
        ),
      ],
    }).compile();
    app = module.createNestApplication({ logger: false });
    setupApplication(app);
    await app.init();
  });
  beforeEach(async () => {
    await database.clear();
  });
  afterAll(async () => {
    try {
      await app?.close();
    } finally {
      await database?.close();
    }
  });

  it("performs complete CRUD with identity, no-op, and error semantics", async () => {
    const id = randomUUID();
    await request(app.getHttpServer())
      .get("/api/journals")
      .expect(200)
      .expect([]);
    const created = await request(app.getHttpServer())
      .post("/api/journals")
      .send({ id: id.toUpperCase(), name: "  Diario  ", emoji: "👩🏽‍💻" })
      .expect(201)
      .expect("Location", `/api/journals/${id}`);
    expect(created.body).toEqual({
      id,
      name: "Diario",
      emoji: "👩🏽‍💻",
      createdAt: expect.stringMatching(/^\d{4}-.*\.\d{3}Z$/),
      updatedAt: created.body.createdAt,
    });
    await request(app.getHttpServer())
      .get(`/api/journals/${id}`)
      .expect(200)
      .expect(created.body);
    await request(app.getHttpServer())
      .get("/api/journals")
      .expect(200)
      .expect([created.body]);
    await request(app.getHttpServer())
      .patch(`/api/journals/${id}`)
      .send({ name: " Diario " })
      .expect(200)
      .expect(created.body);
    const changed = await request(app.getHttpServer())
      .patch(`/api/journals/${id}`)
      .send({ emoji: "🇪🇸" })
      .expect(200);
    expect(changed.body.createdAt).toBe(created.body.createdAt);
    expect(changed.body.updatedAt > created.body.updatedAt).toBe(true);
    expect(changed.body.name).toBe("Diario");
    const duplicate = await request(app.getHttpServer())
      .post("/api/journals")
      .send({ id, name: "Different", emoji: "📓" })
      .expect(409);
    expect(duplicate.body.code).toBe("JOURNAL_ALREADY_EXISTS");
    await request(app.getHttpServer())
      .delete(`/api/journals/${id}`)
      .expect(204)
      .expect("");
    await request(app.getHttpServer())
      .delete(`/api/journals/${id}`)
      .expect(204)
      .expect("");
    const missing = await request(app.getHttpServer())
      .get(`/api/journals/${id}`)
      .expect(404);
    expect(missing.body.code).toBe("JOURNAL_NOT_FOUND");
    await request(app.getHttpServer())
      .patch(`/api/journals/${id}`)
      .send({ name: "Missing" })
      .expect(404);
  });

  it.each([
    {},
    { id: "invalid", name: "Name", emoji: "📓" },
    { id: randomUUID(), name: " ", emoji: "📓" },
    { id: randomUUID(), name: "Name", emoji: "📓", updatedAt: "now" },
    { id: randomUUID(), name: "Name", emoji: "📓" + "\u0301".repeat(64) },
  ])("rejects invalid requests without persisting: %j", async (body) => {
    const result = await request(app.getHttpServer())
      .post("/api/journals")
      .send(body)
      .expect(400);
    expect(result.body.code).toBe("VALIDATION_FAILED");
    await request(app.getHttpServer())
      .get("/api/journals")
      .expect(200)
      .expect([]);
  });

  it("rejects invalid PATCH bodies, IDs and query parameters", async () => {
    const id = randomUUID();
    for (const body of [
      {},
      { name: null },
      { emoji: "text" },
      { createdAt: "now" },
      { id },
      { name: "a".repeat(81) },
    ]) {
      await request(app.getHttpServer())
        .patch(`/api/journals/${id}`)
        .send(body)
        .expect(400);
    }
    await request(app.getHttpServer()).get("/api/journals/invalid").expect(400);
    await request(app.getHttpServer()).get("/api/journals?limit=1").expect(400);
  });
});

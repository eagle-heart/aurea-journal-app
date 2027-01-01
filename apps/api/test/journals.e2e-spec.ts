import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import { AppModule } from "../src/app.module";
import { validateEnvironment } from "../src/config/environment";
import { setupApplication } from "../src/setup";
import { PrismaService } from "../src/prisma/prisma.service";
import { JournalsService } from "../src/journals/journals.service";
import { journalError } from "../src/journals/journal-error";

const id = "a9de7fea-3244-4a2f-9f63-cbd2191187bb";
const record = {
  id,
  name: "Name",
  emoji: "📓",
  createdAt: "2026-12-31T10:00:00.123Z",
  updatedAt: "2026-12-31T10:00:00.123Z",
};

describe("Journal HTTP contracts (no database)", () => {
  let app: INestApplication;
  const service = {
    findAll: jest.fn(),
    findOne: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [
        AppModule.register(
          validateEnvironment({
            NODE_ENV: "test",
            ENABLE_JOURNAL_CRUD: "true",
            DATABASE_URL:
              "mysql://aurea_test:unused@127.0.0.1:3306/aurea_test_http",
          }),
        ),
      ],
    })
      .overrideProvider(PrismaService)
      .useValue({})
      .overrideProvider(JournalsService)
      .useValue(service)
      .compile();
    app = module.createNestApplication({ logger: false });
    setupApplication(app);
    await app.init();
  });
  afterAll(async () => {
    await app?.close();
  });
  beforeEach(() => {
    jest.resetAllMocks();
    service.findAll.mockResolvedValue([record]);
    service.findOne.mockResolvedValue(record);
    service.create.mockResolvedValue(record);
    service.update.mockResolvedValue(record);
  });

  it("returns the defined list, detail, create, PATCH, and DELETE responses", async () => {
    await request(app.getHttpServer())
      .get("/api/journals")
      .expect(200)
      .expect([record]);
    await request(app.getHttpServer())
      .get(`/api/journals/${id}`)
      .expect(200)
      .expect(record);
    await request(app.getHttpServer())
      .post("/api/journals")
      .send({ id: id.toUpperCase(), name: " Name ", emoji: "📓" })
      .expect(201)
      .expect("Location", `/api/journals/${id}`)
      .expect(record);
    expect(service.create).toHaveBeenCalledWith({
      id,
      name: "Name",
      emoji: "📓",
    });
    await request(app.getHttpServer())
      .patch(`/api/journals/${id}`)
      .send({ name: "Name" })
      .expect(200)
      .expect(record);
    const result = await request(app.getHttpServer())
      .delete(`/api/journals/${id}`)
      .expect(204);
    expect(result.text).toBe("");
    await request(app.getHttpServer()).get("/journals").expect(404);
  });

  it.each([
    {},
    { id, name: "Name", emoji: "📓", createdAt: record.createdAt },
    { id, name: " ", emoji: "📓" },
  ])("rejects invalid creation %j", async (body) => {
    const result = await request(app.getHttpServer())
      .post("/api/journals")
      .send(body)
      .expect(400);
    expect(result.body.code).toBe("VALIDATION_FAILED");
    expect(service.create).not.toHaveBeenCalled();
  });

  it("validates IDs, immutable fields, query parameters, bodies and content types", async () => {
    await request(app.getHttpServer()).get("/api/journals/invalid").expect(400);
    await request(app.getHttpServer())
      .get("/api/journals?limit=10")
      .expect(400);
    await request(app.getHttpServer())
      .patch(`/api/journals/${id}`)
      .send({})
      .expect(400);
    await request(app.getHttpServer())
      .patch(`/api/journals/${id}`)
      .send({ updatedAt: record.updatedAt })
      .expect(400);
    await request(app.getHttpServer())
      .post("/api/journals")
      .type("text")
      .send("private text")
      .expect(415);
    await request(app.getHttpServer())
      .delete(`/api/journals/${id}`)
      .send({ name: "private" })
      .expect(400);
  });

  it("sanitizes parser failures and oversized request bodies", async () => {
    const malformed = await request(app.getHttpServer())
      .post("/api/journals")
      .type("json")
      .send('{"private":"secret"')
      .expect(400);
    expect(malformed.body.code).toBe("INVALID_JSON");
    expect(JSON.stringify(malformed.body)).not.toContain("secret");
    const large = await request(app.getHttpServer())
      .post("/api/journals")
      .send({ name: "a".repeat(17000) })
      .expect(413);
    expect(large.body.code).toBe("PAYLOAD_TOO_LARGE");
  });

  it.each([
    [404, "JOURNAL_NOT_FOUND"],
    [409, "JOURNAL_ALREADY_EXISTS"],
    [503, "PERSISTENCE_UNAVAILABLE"],
  ])("maps expected HTTP error %s", async (status, code) => {
    service.create.mockRejectedValue(
      journalError(Number(status), String(code), "Safe message."),
    );
    const result = await request(app.getHttpServer())
      .post("/api/journals")
      .send({ id, name: "Name", emoji: "📓" })
      .expect(Number(status));
    expect(result.body.code).toBe(code);
  });

  it("never returns raw unexpected error messages or stacks", async () => {
    service.findAll.mockRejectedValue(new Error("private SQL and password"));
    const result = await request(app.getHttpServer())
      .get("/api/journals")
      .expect(500);
    expect(result.body).toEqual({
      statusCode: 500,
      code: "INTERNAL_ERROR",
      message: "An internal error occurred.",
    });
    const mixedCase = await request(app.getHttpServer())
      .get("/API/JOURNALS")
      .expect(500);
    expect(mixedCase.body).toEqual(result.body);
  });
});

describe.each(["test", "production"])(
  "Disabled Journal routes in %s",
  (NODE_ENV) => {
    let app: INestApplication;
    beforeAll(async () => {
      const module = await Test.createTestingModule({
        imports: [AppModule.register(validateEnvironment({ NODE_ENV }))],
      }).compile();
      app = module.createNestApplication({ logger: false });
      setupApplication(app);
      await app.init();
    });
    afterAll(async () => {
      await app?.close();
    });

    it("has no Prisma provider, serves health, and exposes no CRUD route", async () => {
      expect(() => app.get(PrismaService)).toThrow();
      await request(app.getHttpServer())
        .get("/api/health")
        .expect(200)
        .expect({ status: "ok" });
      for (const method of ["get", "post", "patch", "delete"] as const) {
        const client = request(app.getHttpServer());
        await client[method]("/api/journals").expect(404);
        await client[method](`/api/journals/${id}`).expect(404);
      }
    });
  },
);

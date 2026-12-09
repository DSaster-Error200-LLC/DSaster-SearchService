import type { Server } from "node:http";
import { INestApplication } from "@nestjs/common";
import request from "supertest";

import { EventRepository } from "@app/events/application/ports/event.repository.js";
import { event, eventJson } from "@test/fixtures/event.fixtures.js";
import { createTestApp } from "@test/utils/create-test-app.js";

describe("GET /debug/events (e2e)", () => {
  let app: INestApplication<Server>;
  const http = () => request(app.getHttpServer());

  beforeEach(async () => {
    app = await createTestApp();
  });

  afterEach(async () => {
    await app.close();
  });

  it("returns the details of every event", async () => {
    await app.get(EventRepository).save(event);

    const res = await http().get("/debug/events");

    expect(res.status).toBe(200);
    expect(res.body).toEqual([eventJson]);
  });

  it("returns an empty list when there are no events", async () => {
    const res = await http().get("/debug/events");

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });
});

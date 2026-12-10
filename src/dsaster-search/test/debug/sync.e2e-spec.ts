import type { Server } from "node:http";
import { INestApplication } from "@nestjs/common";
import request from "supertest";

import { EventRepository } from "@app/events/application/ports/event.repository.js";
import { event, eventId } from "@test/fixtures/event.fixtures.js";
import { createTestApp } from "@test/utils/create-test-app.js";

describe("POST /debug/sync (e2e)", () => {
  let app: INestApplication<Server>;
  const http = () => request(app.getHttpServer());

  beforeEach(async () => {
    app = await createTestApp();
  });

  afterEach(async () => {
    await app.close();
  });

  it("returns 503 and keeps the events when Event Service is not configured", async () => {
    await app.get(EventRepository).save(event);

    const res = await http().post("/debug/sync");

    expect(res.status).toBe(503);
    expect(res.body).toEqual({
      statusCode: 503,
      error: "Service Unavailable",
      message: "Event sync is not configured: KAFKA_BROKERS is not set",
    });
    expect((await http().get(`/events/${eventId}`)).status).toBe(200);
  });
});

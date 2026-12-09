import type { Server } from "node:http";
import { INestApplication } from "@nestjs/common";
import request from "supertest";

import { EventRepository } from "@app/events/application/ports/event.repository.js";
import { event, eventId } from "@test/fixtures/event.fixtures.js";
import { createTestApp } from "@test/utils/create-test-app.js";

describe("DELETE /debug/events/{eventId} (e2e)", () => {
  let app: INestApplication<Server>;
  const http = () => request(app.getHttpServer());

  beforeEach(async () => {
    app = await createTestApp();
  });

  afterEach(async () => {
    await app.close();
  });

  it("deletes the event, so it stops showing up in search", async () => {
    await app.get(EventRepository).save(event);

    const res = await http().delete(`/debug/events/${eventId}`);

    expect(res.status).toBe(204);
    expect((await http().get(`/events/${eventId}`)).status).toBe(404);
    expect((await http().get("/events").query({ name: "rock" })).body).toEqual(
      [],
    );
  });

  it("returns 404 when the event does not exist", async () => {
    const res = await http().delete(`/debug/events/${eventId}`);

    expect(res.status).toBe(404);
    expect(res.body).toEqual({
      statusCode: 404,
      error: "Not Found",
      message: `Event ${eventId} not found`,
    });
  });

  it("rejects an id that is not a guid", async () => {
    const res = await http().delete("/debug/events/not-a-guid");

    expect(res.status).toBe(400);
  });
});

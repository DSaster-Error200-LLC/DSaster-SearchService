import type { Server } from "node:http";
import { INestApplication } from "@nestjs/common";
import request from "supertest";

import { eventId } from "@test/fixtures/event.fixtures.js";
import { createTestApp } from "@test/utils/create-test-app.js";

const traceId = "0af7651916cd43dd8448eb211c80319c";
const traceparent = `00-${traceId}-b7ad6b7169203331-01`;

describe("X-Trace-Id (e2e)", () => {
  let app: INestApplication<Server>;
  const http = () => request(app.getHttpServer());

  beforeEach(async () => {
    app = await createTestApp();
  });

  afterEach(async () => {
    await app.close();
  });

  it("returns the trace id of the traceparent sent with the request", async () => {
    const res = await http()
      .get("/events")
      .query({ name: "rock" })
      .set("traceparent", traceparent);

    expect(res.status).toBe(200);
    expect(res.headers["x-trace-id"]).toBe(traceId);
  });

  it("starts a new trace when the request has no traceparent", async () => {
    const res = await http().get("/events").query({ name: "rock" });

    expect(res.headers["x-trace-id"]).toMatch(/^[0-9a-f]{32}$/);
  });

  it("returns the trace id of a failed request", async () => {
    const res = await http()
      .get(`/events/${eventId}`)
      .set("traceparent", traceparent);

    expect(res.status).toBe(404);
    expect(res.headers["x-trace-id"]).toBe(traceId);
  });

  it("does not trace the health check", async () => {
    const res = await http().get("/health").set("traceparent", traceparent);

    expect(res.status).toBe(200);
    expect(res.headers["x-trace-id"]).toBeUndefined();
  });
});

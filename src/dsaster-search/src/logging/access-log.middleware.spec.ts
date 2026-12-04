import type { Request } from "express";
import { getRouteTemplate } from "./access-log.middleware.js";

describe("getRouteTemplate", () => {
  it("returns a matched route template", () => {
    const request = Object.assign(
      { route: { path: "/events/:eventId" }, baseUrl: "" },
      {},
    ) as Request;

    expect(getRouteTemplate(request)).toBe("/events/:eventId");
  });

  it("supports arrays of route templates", () => {
    const request = Object.assign(
      { route: { path: ["/events", "/shows"] }, baseUrl: "/api" },
      {},
    ) as Request;

    expect(getRouteTemplate(request)).toBe("/api/events|/shows");
  });

  it("returns unmatched when route metadata is unavailable", () => {
    const request = Object.assign({ baseUrl: "" }, {}) as Request;

    expect(getRouteTemplate(request)).toBe("unmatched");
  });
});

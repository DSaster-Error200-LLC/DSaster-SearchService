import type { Request } from "express";
import {
  createAccessLogMiddleware,
  getRouteTemplate,
} from "./access-log.middleware.js";

describe("createAccessLogMiddleware", () => {
  it.each([
    "/swagger",
    "/swagger/",
    "/swagger/swagger-ui-init.js",
    "/swagger-json",
  ])("does not log ignored path %s", (path) => {
    const logger = { log: vi.fn() };
    const response = { once: vi.fn() };
    const next = vi.fn();
    const middleware = createAccessLogMiddleware(logger as never, [
      "/swagger",
      "/swagger-json",
    ]);

    middleware({ path } as Request, response as never, next);

    expect(response.once).not.toHaveBeenCalled();
    expect(logger.log).not.toHaveBeenCalled();
    expect(next).toHaveBeenCalledOnce();
  });
});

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

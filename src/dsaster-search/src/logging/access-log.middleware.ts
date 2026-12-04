import type { ConsoleLogger } from "@nestjs/common";
import type { NextFunction, Request, Response } from "express";

export function createAccessLogMiddleware(logger: ConsoleLogger) {
  return (request: Request, response: Response, next: NextFunction): void => {
    const startedAt = process.hrtime.bigint();
    let logged = false;

    response.once("close", () => {
      if (logged) {
        return;
      }
      logged = true;

      const route = getRouteTemplate(request);
      if (route === "/health") {
        return;
      }

      const durationMs =
        Number(process.hrtime.bigint() - startedAt) / 1_000_000;

      logger.log(
        "Request completed",
        {
          method: request.method,
          route,
          status: response.statusCode,
          durationMs: Math.round(durationMs * 100) / 100,
        },
        "HttpAccess",
      );
    });

    next();
  };
}

export function getRouteTemplate(request: Request): string {
  const routeMetadata: unknown = request.route;

  if (
    typeof routeMetadata !== "object" ||
    routeMetadata === null ||
    !("path" in routeMetadata)
  ) {
    return "unmatched";
  }

  const routePath = routeMetadata.path;
  if (typeof routePath === "string") {
    return `${request.baseUrl}${routePath}`;
  }

  if (
    Array.isArray(routePath) &&
    routePath.every((path): path is string => typeof path === "string")
  ) {
    return `${request.baseUrl}${routePath.join("|")}`;
  }

  return "unmatched";
}

import type { ConsoleLogger } from "@nestjs/common";
import type { NextFunction, Request, Response } from "express";

export function createAccessLogMiddleware(
  logger: ConsoleLogger,
  ignoredPathPrefixes: readonly string[] = [],
) {
  return (request: Request, response: Response, next: NextFunction): void => {
    if (
      ignoredPathPrefixes.some(
        (prefix) =>
          request.path === prefix || request.path.startsWith(`${prefix}/`),
      )
    ) {
      next();
      return;
    }

    const startedAt = process.hrtime.bigint();
    let logged = false;

    response.once("close", () => {
      if (logged) {
        return;
      }
      logged = true;

      const route = getRouteTemplate(request);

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
  const route: unknown = request.route;

  if (typeof route !== "object" || route === null || !("path" in route)) {
    return "unmatched";
  }

  const { path } = route;

  if (typeof path === "string") {
    return path;
  }

  if (
    Array.isArray(path) &&
    path.every((segment): segment is string => typeof segment === "string")
  ) {
    return path.join("|");
  }

  return "unmatched";
}

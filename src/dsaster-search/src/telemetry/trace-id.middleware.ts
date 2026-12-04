import type { NextFunction, Request, Response } from "express";

import { isSpanContextValid, trace } from "@opentelemetry/api";

export const TRACE_ID_HEADER = "X-Trace-Id";

/** Puts the trace id of the request in the response, errors included. */
export function traceIdMiddleware(
  _request: Request,
  response: Response,
  next: NextFunction,
): void {
  const spanContext = trace.getActiveSpan()?.spanContext();

  if (spanContext && isSpanContextValid(spanContext)) {
    response.setHeader(TRACE_ID_HEADER, spanContext.traceId);
  }

  next();
}

import type { NextFunction, Request, Response } from "express";

import { context, trace, TraceFlags } from "@opentelemetry/api";
import { AsyncLocalStorageContextManager } from "@opentelemetry/context-async-hooks";

import { TRACE_ID_HEADER, traceIdMiddleware } from "./trace-id.middleware.js";

const spanContext = {
  traceId: "0af7651916cd43dd8448eb211c80319c",
  spanId: "b7ad6b7169203331",
  traceFlags: TraceFlags.SAMPLED,
};

describe("traceIdMiddleware", () => {
  beforeAll(() => {
    context.setGlobalContextManager(
      new AsyncLocalStorageContextManager().enable(),
    );
  });

  afterAll(() => {
    context.disable();
  });

  function run() {
    const setHeader = vi.fn();
    const next: NextFunction = vi.fn();

    traceIdMiddleware(
      {} as Request,
      { setHeader } as unknown as Response,
      next,
    );

    return { setHeader, next };
  }

  it("puts the trace id of the request in the response", () => {
    const requestContext = trace.setSpanContext(context.active(), spanContext);

    const { setHeader, next } = context.with(requestContext, run);

    expect(TRACE_ID_HEADER).toBe("X-Trace-Id");
    expect(setHeader).toHaveBeenCalledWith("X-Trace-Id", spanContext.traceId);
    expect(next).toHaveBeenCalledOnce();
  });

  it("sets no header when the request has no trace", () => {
    const { setHeader, next } = run();

    expect(setHeader).not.toHaveBeenCalled();
    expect(next).toHaveBeenCalledOnce();
  });
});

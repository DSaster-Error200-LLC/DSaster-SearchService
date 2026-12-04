import { context, trace, TraceFlags } from "@opentelemetry/api";
import { AsyncLocalStorageContextManager } from "@opentelemetry/context-async-hooks";

import { TraceContextLogger } from "./trace-context-logger.js";

const spanContext = {
  traceId: "0af7651916cd43dd8448eb211c80319c",
  spanId: "b7ad6b7169203331",
  traceFlags: TraceFlags.SAMPLED,
};

describe("TraceContextLogger", () => {
  beforeAll(() => {
    context.setGlobalContextManager(
      new AsyncLocalStorageContextManager().enable(),
    );
  });

  afterAll(() => {
    context.disable();
  });

  function logLine(
    log: (logger: TraceContextLogger) => void,
  ): Record<string, unknown> {
    const logger = new TraceContextLogger({ json: true, flattenParams: true });
    const write = vi
      .spyOn(process.stdout, "write")
      .mockImplementation(() => true);

    try {
      log(logger);
      return JSON.parse(String(write.mock.calls[0]?.[0])) as Record<
        string,
        unknown
      >;
    } finally {
      write.mockRestore();
    }
  }

  it("adds the trace and span of the request to a JSON line", () => {
    const requestContext = trace.setSpanContext(context.active(), spanContext);

    const line = context.with(requestContext, () =>
      logLine((logger) => logger.log("Inside a request", "Test")),
    );

    expect(line).toMatchObject({
      level: "log",
      message: "Inside a request",
      context: "Test",
      trace_id: spanContext.traceId,
      span_id: spanContext.spanId,
    });
  });

  it("adds no trace outside a request", () => {
    const line = logLine((logger) => logger.log("Outside a request", "Test"));

    expect(line).not.toHaveProperty("trace_id");
    expect(line).not.toHaveProperty("span_id");
  });
});

import { context, trace, TraceFlags } from "@opentelemetry/api";
import { AsyncLocalStorageContextManager } from "@opentelemetry/context-async-hooks";

import {
  TraceContextLogger,
  withKafkaMessageFields,
} from "./trace-context-logger.js";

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

  it("keeps each Kafka message's fields across asynchronous work", async () => {
    const parent = trace.setSpanContext(context.active(), spanContext);
    const messages = [
      { event_id: "one", type: "EventPublished" },
      { event_id: "two", type: "EventUpdated" },
    ];
    const lines = await context.with(parent, () =>
      Promise.all(
        messages.map((fields) =>
          withKafkaMessageFields(fields, async () => {
            await Promise.resolve();
            return logLine((logger) => logger.warn("Inside a message", "Test"));
          }),
        ),
      ),
    );
    for (const [i, line] of lines.entries()) {
      expect(line).toMatchObject({
        ...messages[i],
        trace_id: spanContext.traceId,
        span_id: spanContext.spanId,
      });
    }
    const outside = logLine((logger) =>
      logger.log("Outside a message", "Test"),
    );
    expect(outside).not.toHaveProperty("event_id");
    expect(outside).not.toHaveProperty("type");
  });
});

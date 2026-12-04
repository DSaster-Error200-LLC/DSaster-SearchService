import { ConsoleLogger, type LogLevel } from "@nestjs/common";

import { isSpanContextValid, trace } from "@opentelemetry/api";

/** A ConsoleLogger whose JSON lines carry the trace and span of the request. */
export class TraceContextLogger extends ConsoleLogger {
  protected override getJsonLogObject(
    message: unknown,
    options: {
      context: string;
      logLevel: LogLevel;
      writeStreamType?: "stdout" | "stderr";
      errorStack?: unknown;
      params?: Record<string, unknown>;
    },
  ) {
    const logObject = super.getJsonLogObject(message, options);
    const spanContext = trace.getActiveSpan()?.spanContext();

    if (spanContext && isSpanContextValid(spanContext)) {
      logObject.trace_id = spanContext.traceId;
      logObject.span_id = spanContext.spanId;
    }

    return logObject;
  }
}

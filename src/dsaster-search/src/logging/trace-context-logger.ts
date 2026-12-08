import { ConsoleLogger, type LogLevel } from "@nestjs/common";

import {
  context,
  createContextKey,
  isSpanContextValid,
  trace,
} from "@opentelemetry/api";

const kafkaMessageKey = createContextKey("dsaster-search.kafka-message");
interface KafkaMessageFields {
  event_id: string | null;
  type: string | null;
}

export function withKafkaMessageFields<T>(
  fields: KafkaMessageFields,
  run: () => T,
): T {
  return context.with(context.active().setValue(kafkaMessageKey, fields), run);
}

/** Adds the active trace and, during Kafka processing, the message identity. */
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

    return Object.assign(logObject, context.active().getValue(kafkaMessageKey));
  }
}

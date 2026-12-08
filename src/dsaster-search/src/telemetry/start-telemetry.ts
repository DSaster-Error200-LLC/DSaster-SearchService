import type { IncomingMessage } from "node:http";

import { OTLPMetricExporter } from "@opentelemetry/exporter-metrics-otlp-http";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-http";
import { ExpressInstrumentation } from "@opentelemetry/instrumentation-express";
import { HttpInstrumentation } from "@opentelemetry/instrumentation-http";
import { KafkaJsInstrumentation } from "@opentelemetry/instrumentation-kafkajs";
import { RuntimeNodeInstrumentation } from "@opentelemetry/instrumentation-runtime-node";
import {
  defaultResource,
  resourceFromAttributes,
} from "@opentelemetry/resources";
import { PeriodicExportingMetricReader } from "@opentelemetry/sdk-metrics";
import { NodeSDK } from "@opentelemetry/sdk-node";
import { NoopSpanProcessor } from "@opentelemetry/sdk-trace";
import { ATTR_SERVICE_VERSION } from "@opentelemetry/semantic-conventions";

let sdk: NodeSDK | undefined;

/**
 * Starts OpenTelemetry tracing. It has to run before the app modules load, so
 * the app loads `instrumentation.ts` with `node --import`.
 *
 * Spans are exported over OTLP only when OTEL_EXPORTER_OTLP_ENDPOINT is set.
 * Without it the spans still exist, which gives requests a trace id, but
 * nothing leaves the process.
 */
export function startTelemetry(
  serviceVersion: string,
  env: NodeJS.ProcessEnv = process.env,
): void {
  if (sdk) {
    return;
  }

  sdk = new NodeSDK({
    resource: defaultResource().merge(
      resourceFromAttributes({ [ATTR_SERVICE_VERSION]: serviceVersion }),
    ),
    instrumentations: [
      new HttpInstrumentation({ ignoreIncomingRequestHook: isHealthCheck }),
      new ExpressInstrumentation(),
      new KafkaJsInstrumentation(),
      new RuntimeNodeInstrumentation(),
    ],
    ...createTraceExportConfig(env),
    ...createMetricExportConfig(env),
    // The SDK would export logs on its own, with its defaults
    logRecordProcessors: [],
  });
  sdk.start();
}

/** Flushes the buffered spans and stops tracing. */
export async function shutdownTelemetry(): Promise<void> {
  const running = sdk;
  sdk = undefined;
  await running?.shutdown();
}

export function createTraceExportConfig(
  env: NodeJS.ProcessEnv = process.env,
):
  | { traceExporter: OTLPTraceExporter }
  | { spanProcessors: NoopSpanProcessor[] } {
  if (env.OTEL_EXPORTER_OTLP_ENDPOINT) {
    return { traceExporter: new OTLPTraceExporter() };
  }

  return { spanProcessors: [new NoopSpanProcessor()] };
}

/**
 * Metrics go over OTLP every 15 seconds, or every OTEL_METRIC_EXPORT_INTERVAL
 * milliseconds, and only when OTEL_EXPORTER_OTLP_ENDPOINT is set.
 */
export function createMetricExportConfig(
  env: NodeJS.ProcessEnv = process.env,
): {
  metricReaders: PeriodicExportingMetricReader[];
} {
  if (!env.OTEL_EXPORTER_OTLP_ENDPOINT) {
    return { metricReaders: [] };
  }

  return {
    metricReaders: [
      new PeriodicExportingMetricReader({
        exporter: new OTLPMetricExporter(),
        exportIntervalMillis: Number(env.OTEL_METRIC_EXPORT_INTERVAL) || 15_000,
      }),
    ],
  };
}

function isHealthCheck(request: IncomingMessage): boolean {
  return request.url?.split("?")[0] === "/health";
}

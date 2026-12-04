import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-http";
import { NoopSpanProcessor } from "@opentelemetry/sdk-trace";

import {
  createMetricExportConfig,
  createTraceExportConfig,
} from "./start-telemetry.js";

const endpoint = { OTEL_EXPORTER_OTLP_ENDPOINT: "http://localhost:4318" };

describe("createTraceExportConfig", () => {
  it("exports nothing when OTEL_EXPORTER_OTLP_ENDPOINT is not set", () => {
    const config = createTraceExportConfig({});

    expect(config).not.toHaveProperty("traceExporter");
    expect(
      "spanProcessors" in config && config.spanProcessors[0],
    ).toBeInstanceOf(NoopSpanProcessor);
  });

  it("exports the spans over OTLP when OTEL_EXPORTER_OTLP_ENDPOINT is set", () => {
    const config = createTraceExportConfig(endpoint);

    expect("traceExporter" in config && config.traceExporter).toBeInstanceOf(
      OTLPTraceExporter,
    );
  });
});

describe("createMetricExportConfig", () => {
  const interval = (config: ReturnType<typeof createMetricExportConfig>) =>
    (config.metricReaders[0] as unknown as { _exportInterval: number })
      ._exportInterval;

  it("exports nothing when OTEL_EXPORTER_OTLP_ENDPOINT is not set", () => {
    expect(createMetricExportConfig({}).metricReaders).toEqual([]);
  });

  it("exports every 15 seconds by default", () => {
    expect(interval(createMetricExportConfig(endpoint))).toBe(15_000);
  });

  it("exports every OTEL_METRIC_EXPORT_INTERVAL milliseconds", () => {
    const config = createMetricExportConfig({
      ...endpoint,
      OTEL_METRIC_EXPORT_INTERVAL: "30000",
    });

    expect(interval(config)).toBe(30_000);
  });
});

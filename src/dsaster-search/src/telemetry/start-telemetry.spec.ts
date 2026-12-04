import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-http";
import { NoopSpanProcessor } from "@opentelemetry/sdk-trace";

import { createTraceExportConfig } from "./start-telemetry.js";

describe("createTraceExportConfig", () => {
  it("exports nothing when OTEL_EXPORTER_OTLP_ENDPOINT is not set", () => {
    const config = createTraceExportConfig({});

    expect(config).not.toHaveProperty("traceExporter");
    expect(
      "spanProcessors" in config && config.spanProcessors[0],
    ).toBeInstanceOf(NoopSpanProcessor);
  });

  it("exports the spans over OTLP when OTEL_EXPORTER_OTLP_ENDPOINT is set", () => {
    const config = createTraceExportConfig({
      OTEL_EXPORTER_OTLP_ENDPOINT: "http://localhost:4318",
    });

    expect("traceExporter" in config && config.traceExporter).toBeInstanceOf(
      OTLPTraceExporter,
    );
  });
});

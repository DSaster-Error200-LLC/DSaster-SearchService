import { startTelemetry } from "@app/telemetry/start-telemetry.js";

// Gives the requests of the e2e tests a trace, without exporting anything
startTelemetry("0.0.0-test", {});

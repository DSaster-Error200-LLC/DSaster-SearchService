import { Injectable, type OnApplicationShutdown } from "@nestjs/common";

import { shutdownTelemetry } from "./start-telemetry.js";

/** Flushes the buffered spans when the app shuts down, as on SIGTERM. */
@Injectable()
export class TelemetryShutdown implements OnApplicationShutdown {
  async onApplicationShutdown(): Promise<void> {
    await shutdownTelemetry();
  }
}

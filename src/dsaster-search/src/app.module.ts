import { Module } from "@nestjs/common";
import { EventsModule } from "./events/events.module.js";
import { HealthModule } from "./health/health.module.js";
import { TelemetryShutdown } from "./telemetry/telemetry-shutdown.js";

@Module({
  imports: [EventsModule, HealthModule],
  providers: [TelemetryShutdown],
})
export class AppModule {}

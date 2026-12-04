import type { Server } from "node:http";
import { INestApplication } from "@nestjs/common";
import { Test, TestingModule } from "@nestjs/testing";

import { AppModule } from "@app/app.module.js";
import { configureApp } from "@app/config/configuration.js";
import { TelemetryShutdown } from "@app/telemetry/telemetry-shutdown.js";

export async function createTestApp(): Promise<INestApplication<Server>> {
  // The tests close each app they create, but telemetry keeps running for the
  // whole test file
  const moduleFixture: TestingModule = await Test.createTestingModule({
    imports: [AppModule],
  })
    .overrideProvider(TelemetryShutdown)
    .useValue({})
    .compile();

  const app = moduleFixture.createNestApplication<INestApplication<Server>>();
  configureApp(app);
  await app.init();

  return app;
}

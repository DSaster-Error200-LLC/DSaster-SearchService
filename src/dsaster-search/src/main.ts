import { ConsoleLogger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { SwaggerModule } from "@nestjs/swagger";

import { RegisterEventUseCase } from "./events/application/use-cases/register-event.use-case.js";

import { AppModule } from "./app.module.js";

import { getAppVersion } from "./config/app-version.js";
import { getPublicBasePath } from "./config/public-base-path.js";
import { createOpenApiDocument } from "./config/openapi.js";
import { configureApp } from "./config/configuration.js";
import { seedExampleEvents } from "./config/seed-example-events.js";

import { createAccessLogMiddleware } from "./logging/access-log.middleware.js";
import { createLogger } from "./logging/create-logger.js";
import { getLogLevels } from "./logging/log-levels.js";
import {
  logFatal,
  registerProcessHandlers,
} from "./logging/process-handlers.js";

const isProduction = process.env.NODE_ENV === "production";
const logger = createLogger(isProduction);
registerProcessHandlers(logger);

const swaggerPath = "swagger";

try {
  logger.setLogLevels(getLogLevels());
  await bootstrap(logger, isProduction);
} catch (error) {
  logFatal(logger, error, "Bootstrap");
  process.exit(1);
}

async function bootstrap(logger: ConsoleLogger, isProduction: boolean) {
  const version = getAppVersion();
  const app = await NestFactory.create(AppModule, { logger });
  app.use(
    createAccessLogMiddleware(logger, [
      "/favicon.ico",
      "/health",
      `/${swaggerPath}`,
      `/${swaggerPath}-json`,
    ]),
  );
  app.useLogger(logger);

  SwaggerModule.setup(swaggerPath, app, () =>
    createOpenApiDocument(app, version, getPublicBasePath()),
  );

  configureApp(app);
  app.enableShutdownHooks();

  // The lifecycle hooks, such as creating the Elasticsearch index, run before
  // the example events are registered
  await app.init();
  await seedExampleEvents(app.get(RegisterEventUseCase));

  await app.listen(process.env.PORT ?? 5201);

  const url = await app.getUrl();
  const swaggerUrl = `${url}/${swaggerPath}`;

  logger.log(`Version ${version}`, "bootstrap");
  logger.log(`Listening on ${hyperlink(url, isProduction)}`, "bootstrap");
  logger.log(
    `Swagger available on ${hyperlink(swaggerUrl, isProduction)}`,
    "bootstrap",
  );
}

function hyperlink(url: string, isProduction: boolean): string {
  if (isProduction) {
    return url;
  }

  return `\x1b]8;;${url}\x07${url}\x1b]8;;\x07`;
}

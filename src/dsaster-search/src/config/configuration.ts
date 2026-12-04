import { INestApplication, ValidationPipe } from "@nestjs/common";

import { traceIdMiddleware } from "@app/telemetry/trace-id.middleware.js";

export function configureApp(app: INestApplication) {
  app.use(traceIdMiddleware);
  app.useGlobalPipes(createValidationPipe());
}

function createValidationPipe() {
  return new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    forbidUnknownValues: true,
    transform: true,
  });
}

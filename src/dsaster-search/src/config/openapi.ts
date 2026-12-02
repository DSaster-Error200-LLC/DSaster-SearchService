import { INestApplication } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";

/**
 * Builds the OpenAPI document. With a basePath (the prefix a gateway publishes
 * the API under, see getPublicBasePath), it is listed as the server, so Swagger
 * UI sends its requests under that prefix instead of to the host root.
 */
export function createOpenApiDocument(
  app: INestApplication,
  version: string,
  basePath?: string,
) {
  const builder = new DocumentBuilder()
    .setTitle("DSaster-Search")
    .setVersion(version);

  if (basePath) {
    builder.addServer(basePath);
  }

  return SwaggerModule.createDocument(app, builder.build());
}

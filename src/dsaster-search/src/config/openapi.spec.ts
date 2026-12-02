import { INestApplication } from "@nestjs/common";

import { createTestApp } from "@test/utils/create-test-app.js";

import { createOpenApiDocument } from "./openapi.js";

describe("createOpenApiDocument", () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it("lists the base path as the server", () => {
    const document = createOpenApiDocument(app, "1.0.0", "/search");

    expect(document.servers).toEqual([{ url: "/search" }]);
  });

  it("lists no server without a base path", () => {
    const document = createOpenApiDocument(app, "1.0.0");

    expect(document.servers).toEqual([]);
  });

  it("keeps the paths relative to the server", () => {
    const document = createOpenApiDocument(app, "1.0.0", "/search");

    expect(Object.keys(document.paths)).toContain("/events");
  });
});

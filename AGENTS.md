# AGENTS.md

Guide for AI coding agents working in this repository.

DSaster-SearchService is the search backend of the DSaster ticketing system: a NestJS + TypeScript service that owns event search. See [README.md](./README.md) for the overview.

## Project layout

The application lives in `src/dsaster-search`. Run every command from that directory.

```text
src/dsaster-search/
├── src/
│   ├── main.ts               # Bootstrap: configureApp, Swagger at /swagger
│   ├── instrumentation.ts    # OpenTelemetry setup, loaded before main.ts with node --import
│   ├── app.module.ts         # Root module
│   ├── config/
│   │   ├── configuration.ts  # configureApp: global ValidationPipe
│   │   ├── kafka-config.ts   # KAFKA_BROKERS, KAFKA_EVENTS_TOPIC, EVENT_SERVICE_URL and VENUE_SERVICE_URL
│   │   ├── openapi.ts        # OpenAPI document builder
│   │   └── seed-example-events.ts # Example events registered at startup outside production
│   └── events/               # Events feature module, split into layers (see Architecture)
│       ├── domain/
│       │   ├── entities/     # Types with identity (Event)
│       │   ├── value-objects/ # Types defined only by their values (Venue)
│       │   └── errors/       # Domain errors
│       ├── application/
│       │   ├── ports/        # EventRepository, PublishedEventSource, VenueDirectory and SearchMetrics ports
│       │   ├── models/       # Use case input and output models
│       │   └── use-cases/    # Use cases and their specs
│       ├── infrastructure/   # Port implementations, createEventRepository and the Kafka consumer
│       ├── presentation/
│       │   ├── controllers/  # Controllers and their specs
│       │   ├── filters/      # Exception filters (domain errors to HTTP)
│       │   └── dto/          # Request and response DTOs
│       └── events.module.ts  # Wires the layers together
├── Dockerfile                # Multi-stage image of the app
├── .dockerignore             # Allowlist for the Docker build context
├── scripts/                  # generate-openapi.ts, print-app-version.ts and with-app-version.ts (APP_VERSION for pnpm compose)
├── openapi.yml               # Generated OpenAPI spec (not committed)
└── test/
    ├── events/               # e2e tests, one file per endpoint (*.e2e-spec.ts)
    ├── contracts/            # Shared behavior every port implementation must pass
    ├── fixtures/             # Shared test data, used by unit and e2e tests
    └── utils/                # Test helpers such as createTestApp
```

Current state: events are stored in Elasticsearch (`ElasticsearchEventRepository`) when `ELASTICSEARCH_URL` is set, and in `InMemoryEventRepository` otherwise (they are lost on restart). `createEventRepository` picks one at startup. With `KAFKA_BROKERS` set, `KafkaEventLifecycleConsumer` loads the published events from Event Service at startup and then applies its `events.lifecycle` messages, with each venue's name and city read from Venue Service. `POST /events/{eventId}` also registers events so they show up in search results.

Unless `NODE_ENV` is `production`, `main.ts` registers the example event of BookingService at startup (`src/config/seed-example-events.ts`), after `app.init()` so the Elasticsearch index exists. The tests do not go through `main.ts`, so they start without it.

## Architecture

Feature modules follow Clean Architecture. The dependency rule is: **source code dependencies only point inwards**.

```text
presentation ──▶ application ──▶ domain
infrastructure ──▶ application + domain
```

| Layer | Contains | May depend on |
|---|---|---|
| `domain/` | Entities (types with an identity, such as `Event`) in `entities/`, value objects (types without identity, defined only by their values, such as `Venue`) in `value-objects/`, domain errors in `errors/` | Nothing |
| `application/` | Use cases in `use-cases/`, repository ports (abstract classes) in `ports/`, use case input and output models such as `RegisterEventCommand` and `EventDetails` in `models/` | `domain/` |
| `infrastructure/` | Port implementations such as `InMemoryEventRepository`, `ElasticsearchEventRepository`, `EventServicePublishedEventSource` and `VenueServiceVenueDirectory`, and the Kafka consumer `KafkaEventLifecycleConsumer`, which calls the use cases | `application/`, `domain/`, frameworks |
| `presentation/` | Controllers in `controllers/`, exception filters in `filters/`, request and response DTOs in `dto/` | `application/`, `domain/`, frameworks |

Rules:

* **`domain/` and `application/` are framework-free.** No `@nestjs/*`, `class-validator` or `class-transformer` imports, and no `@Injectable()` on use cases. ESLint enforces this and the dependency rule; spec files are exempt.
* **Use cases are plain classes** with an `execute` method, registered in the module with `useFactory` and `inject`.
* **Entities do not cross the boundary.** Use cases return output models (`EventPreview`, `EventDetails`), never domain entities. Response DTOs `implements` those models so the compiler checks they match.
* **Ports are abstract classes**, because TypeScript interfaces cannot be DI tokens. Bind them in the module with `{ provide: Port, useClass: Adapter }`.
* **Errors:** use cases throw domain errors (`domain/errors/`), never HTTP exceptions. `presentation/filters/domain-errors.filter.ts` maps them to HTTP responses (for example, already registered to 409 and not found to 404).
* **OpenAPI schema names:** response DTOs set `@ApiSchema({ name })` so the spec uses the model name (`Event`, `EventPreview`) instead of the class name.

Common changes:

* **New use case:** add `application/use-cases/<name>.use-case.ts` and its spec, register it with `useFactory` in the module, call it from the controller, and add its e2e tests in `test/<module>/<name>.e2e-spec.ts`.
* **New storage:** implement the port from `application/ports/` in `infrastructure/` and select it in `createEventRepository` (`infrastructure/create-event-repository.ts`), which the module uses as the `EventRepository` factory. Use cases and domain do not change.
* **New domain error:** add `domain/errors/<name>.error.ts`, then map it in the error filter and its `@Catch(...)` list.

## Requirements

* Node.js >= 24.15.0
* pnpm 12.4.1 (pinned in `package.json`)

## Commands

Run from `src/dsaster-search`:

| Command | Purpose |
|---|---|
| `pnpm install` | Install dependencies |
| `pnpm dev` | Run in watch mode |
| `pnpm build` | Build the project |
| `pnpm lint` | Lint (ESLint) |
| `pnpm format` | Format `.ts` files (Prettier) |
| `pnpm format:check` | Check formatting on the whole project |
| `pnpm test` | Unit tests (`*.spec.ts`) |
| `pnpm test:e2e` | End-to-end tests (`test/**/*.e2e-spec.ts`) |
| `pnpm api` | Generate `openapi.yml` |
| `pnpm --silent app-version` | Print the version derived from the git tags |
| `pnpm compose <args>` | `docker compose` with `APP_VERSION` set, needed to build the `dsaster-search` service |
| `docker build --build-arg APP_VERSION=$(pnpm --silent app-version) -t dsaster-search .` | Build the production image |
| `docker run --rm -p 3000:3000 dsaster-search` | Run the image (API and `/swagger` on port 3000) |

Before finishing a change, run `pnpm lint`, `pnpm format`, `pnpm test`, `pnpm test:e2e` and `pnpm api`. The CI runs the same checks on every pull request.

## Conventions

* **Modules:** ESM only (`"type": "module"`). Relative imports end in `.js`.
* **Imports:** use `./` for files in the same folder and the `@app/*` alias (maps to `src/*`) for anything else, such as imports between layers. Tests use `@test/*` (maps to `test/*`) for fixtures and helpers. ESLint rejects backwards relative imports such as `../`.
* **One type per file:** each exported interface, class or type lives in its own file named after it, including nested payload types such as `VenueResponse` or `RegisterVenueRequest`. A mapper function goes in the same file as the type it builds (for example `toEventDetails` in `event-details.ts`).
* **Formatting:** Prettier with double quotes.
* **Validation:** request DTOs live in `presentation/dto/` and use `class-validator`. The global `ValidationPipe` is created in `configureApp` (`src/config/configuration.ts`) and rejects unknown properties. Tests that boot the app must call `configureApp` too; `createTestApp` (`test/utils/`) already does.
* **Version:** the app needs a version at startup (`src/config/app-version.ts`) and uses it as the Swagger version. It reads `APP_VERSION`; outside production, when it is not set, it derives the version from the git tags (`X.Y.Z`, or `X.Y.Z-dev.N` N commits after the latest tag, in `src/config/git-version.ts`). In production (`NODE_ENV=production`) `APP_VERSION` is required. The Docker image takes it as the `APP_VERSION` build argument: `pnpm compose` sets it from the git tags (`scripts/with-app-version.ts`), and the release pipeline passes the tag's version.
* **Base path:** the app always serves from `/` (no global prefix). When a gateway publishes it under a prefix that it strips, such as `/search`, `PUBLIC_BASE_PATH` (`src/config/public-base-path.ts`) adds that prefix as the OpenAPI server so Swagger UI calls the right URLs.
* **Tracing:** `src/instrumentation.ts` starts OpenTelemetry (`src/telemetry/`) and has to load before the app, so `pnpm dev`, `pnpm start` and the `Dockerfile` run `node --import ./dist/instrumentation.js`. Spans are exported over OTLP only when `OTEL_EXPORTER_OTLP_ENDPOINT` is set. `X-Trace-Id` comes from `traceIdMiddleware`, in `configureApp`, and `TraceContextLogger` adds `trace_id` and `span_id` to the JSON logs. The e2e tests start telemetry in `test/utils/start-telemetry.ts`. Search metrics go through the `SearchMetrics` port, implemented by `OpenTelemetrySearchMetrics` in `infrastructure/`. Keep OpenTelemetry out of `domain/` and `application/`.
* **Shutdown:** `main.ts` calls `app.enableShutdownHooks()`, so on SIGTERM the app finishes the requests in flight and runs the lifecycle hooks before exiting. Keep it out of `configureApp`: tests call that for every app they create, and each call would add signal listeners to the process.
* **API documentation:** annotate every controller method and DTO with `@nestjs/swagger` decorators (operation, parameters, responses and the conditions that produce them).
* **OpenAPI spec:** `pnpm api` generates `openapi.yml` for release; the generated file is not committed.
* **Docker:** `.dockerignore` is an allowlist (`*` followed by `!path` entries), so a new file that the build needs must be allowed there. The image installs with `--ignore-scripts` because `prepare` sets up Husky, and gets pnpm from `packageManager` through Corepack, so the version is not repeated in the `Dockerfile`. Its `HEALTHCHECK` calls `GET /health` on `PORT` (3000 by default), so keep that route available.
* **Tests:** unit tests sit next to the code as `*.spec.ts`. End-to-end tests go in `test/<module>/`, one `*.e2e-spec.ts` file per endpoint, and boot the app with `createTestApp`. Vitest globals are enabled.
  * Reuse the shared data in `test/fixtures/` instead of redefining it in each test. Fixtures live outside `src/` so they never reach the build.
  * Use case tests run against the real `InMemoryEventRepository` instead of mocks. Controller tests import the feature module so they also check the wiring.
  * Every `EventRepository` implementation runs the shared contract in `test/contracts/event-repository.contract.ts` (`it.each(eventRepositoryContract)`). The Elasticsearch run is skipped unless `ELASTICSEARCH_URL` is set.

## Git workflow

* **Commits:** use [Conventional Commits](https://www.conventionalcommits.org/): `type(optional scope): description`. Types in use are `feat`, `fix`, `refactor`, `test`, `docs`, `ci` and `chore` (for example `feat: add event search endpoint`, `ci(api-pr): rename job`).
* **Branches:** `feat/#n`, `task/#n` or `fix/#n`, where `n` is the issue number.
* **Pull requests:** open them against `main`. The CI runs format and lint, build and tests (unit and e2e), and the OpenAPI spec check. It also runs on every push to `main`, which is what lets `scripts/bump.sh` release a commit.
* **Releases:** a release is a `vM.m.p` tag on `main` (`v1.4.2`, never `v1.04.2`), created only with `scripts/bump.sh` (see the Releases section of `src/dsaster-search/README.md`). A pushed tag is a published release, so never move or reuse one. Run the script with `--dry-run` to preview the next version, and do not run it without that flag unless the user asks you to release.

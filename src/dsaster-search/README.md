# DSaster-SearchService

## Project setup

```bash
pnpm install
```

## Run the project

```bash
pnpm dev
```

## Version

The app needs a version to start. It reads it from the `APP_VERSION` environment variable, which the Docker image sets from its build argument.

Outside production, when `APP_VERSION` is not set, the app derives the version from the git tags:

- On a commit tagged `vX.Y.Z`: `X.Y.Z`
- N commits after the latest tag: `X.Y.Z-dev.N`

In production (`NODE_ENV=production`, as in the Docker image) `APP_VERSION` is required.

```bash
pnpm --silent app-version   # prints the version, for example 1.1.0-dev.4
```

A clone without tags cannot derive it: run `git fetch --tags` or set `APP_VERSION`.

## Storage

Events are stored in Elasticsearch (9.5) when the `ELASTICSEARCH_URL` environment variable is set, for example `http://localhost:9200`. The app creates the `events` index on startup if it does not exist.

Without `ELASTICSEARCH_URL`, events are kept in memory and are lost on restart.

```bash
ELASTICSEARCH_URL=http://localhost:9200 pnpm dev
```

With `ELASTICSEARCH_URL` set, `pnpm test` also runs the repository contract (`test/contracts/event-repository.contract.ts`) against that Elasticsearch, using a separate `events-contract-test` index.

## Events from Event Service

With `KAFKA_BROKERS` set, for example `localhost:9092`, the app keeps the events in step with Event Service. At startup it loads the published events from `EVENT_SERVICE_URL` (`GET /api/v1/events`, then each event), then applies the messages of the `events.lifecycle` topic (`KAFKA_EVENTS_TOPIC`) as the `search-service` consumer group. Each message carries the full event; one whose `version` is not newer than the stored copy is skipped.

The messages only carry the venue's id, so the venue's name and city, stored as its location, come from `GET /venues/{id}` of `VENUE_SERVICE_URL`. An event whose venue Venue Service does not have is skipped. `EVENT_SERVICE_URL` and `VENUE_SERVICE_URL` are required with `KAFKA_BROKERS`.

```bash
KAFKA_BROKERS=localhost:9092 EVENT_SERVICE_URL=http://localhost:3000 VENUE_SERVICE_URL=http://localhost:3001 pnpm dev
```

## Tracing

The app continues the trace of the `traceparent` header and sends its spans over OTLP when `OTEL_EXPORTER_OTLP_ENDPOINT` is set, for example `http://localhost:4318`. Set `OTEL_SERVICE_NAME` to name the service. Without the endpoint nothing is exported.

Every response has an `X-Trace-Id` header, and the JSON logs of a request have its `trace_id` and `span_id`. `GET /health` is not traced.

For each Kafka lifecycle message, KafkaJS instrumentation continues the producer's W3C context from the headers. If `traceparent` is absent or invalid, processing starts a new trace. The Elasticsearch client traces its index write under the consumer's `process` span. The JSON logs include the event ID and message type when available. Each attempt logs `kafka message received` and `kafka message processed`, with the outcome and elapsed milliseconds on completion.

`pnpm dev`, `pnpm start` and the Docker image load `src/instrumentation.ts` with `node --import`, before the app.

## Metrics

With `OTEL_EXPORTER_OTLP_ENDPOINT` set, the app also sends metrics over OTLP every 15 seconds, or every `OTEL_METRIC_EXPORT_INTERVAL` milliseconds: the HTTP server request duration, per method, route template and status, and the Node runtime (event loop, heap, GC). `GET /health` is not counted.

These are the metric names Prometheus gets from the OTLP receiver. Other setups may name them differently.

| What                         | PromQL                                                                                                                            |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Requests per hour, per route | `sum by (http_route) (increase(http_server_request_duration_seconds_count{job="dsaster-search"}[1h]))`                            |
| p95 latency, per route       | `histogram_quantile(0.95, sum by (le, http_route) (rate(http_server_request_duration_seconds_bucket{job="dsaster-search"}[5m])))` |
| 5xx rate                     | `sum(rate(http_server_request_duration_seconds_count{job="dsaster-search", http_response_status_code=~"5.."}[5m]))`               |

Searches are counted in `search_requests_total` by `outcome` (`hits`, `no_hits`, `blank` for a search of only spaces, `error`). `search_results` is the number of events returned, `search_query_duration_seconds` the time spent searching per `repository`, `search_query_length` the characters of the trimmed text, `search_results_truncated_total` the searches that reached the 10,000 result cap, and `events_indexed` the events in the index. `search_events_found_total` counts how many times each event was returned by a search, by `event_id` and `event_name`.

The search text is never a label. To see the most searched terms, run with `LOG_LEVEL=debug` and query the `Search` log line in Loki.

`dashboards/dsaster-search.json` is a Grafana dashboard with these and the runtime panels.

## Behind a gateway

When a gateway publishes the API under a path prefix and strips it before forwarding, set `PUBLIC_BASE_PATH` to that prefix, for example `/search`. The app still serves from `/`; the prefix is listed as the server in the OpenAPI document, so Swagger UI at `/search/swagger` sends its requests to `/search/events` instead of `/events`.

```bash
PUBLIC_BASE_PATH=/search pnpm dev
```

Without it, the OpenAPI document lists no server and Swagger UI calls the host it is served from.

## Debug endpoints

Under `/debug`, with the Debug tag in Swagger, to inspect and change the stored events by hand:

- `GET /debug/events` returns the details of every event.
- `POST /debug/events/{eventId}` registers an event so it shows up in search results.
- `DELETE /debug/events/{eventId}` deletes an event (`204`, or `404` when there is none).
- `POST /debug/sync` replaces the stored events with the ones Event Service has published, without restarting the server. It deletes every stored event, including the ones registered by hand, and returns how many were stored (`{ "stored": 12 }`). The stored events are kept if the published ones cannot be read. It answers `503` when `KAFKA_BROKERS` is not set, since Event Service is not configured then.

## Example data

Unless `NODE_ENV` is `production`, the app registers the example event that BookingService seeds ("Rock Fest 2026", id `11111111-1111-1111-1111-111111111111`) at startup. An event that already exists, as in Elasticsearch after a restart, is left as it is.

The Docker image runs with `NODE_ENV=production`, so it does not register it.

## Run with Docker

```bash
docker build --build-arg APP_VERSION=$(pnpm --silent app-version) -t dsaster-search .
docker run --rm -p 5201:5201 dsaster-search
```

The `APP_VERSION` build argument sets the version inside the container, which does not start without it. The release pipeline passes the version of the tag it publishes.

The API is served on `http://localhost:5201` and Swagger on `http://localhost:5201/swagger`.

The image checks `GET /health` every 10 seconds, so `docker ps` shows the container as `healthy` once the app responds.

## Run with Docker Compose

The `docker-compose.yml` defines three services: `elasticsearch`, `kibana` and `dsaster-search`.

`pnpm compose` runs `docker compose` with `APP_VERSION` set from the git tags, which the `dsaster-search` image needs to build. Plain `docker compose` works for the commands that do not build it.

### Everything at once (backend + Elasticsearch + Kibana):

```bash
pnpm compose up --build
```

- API on `http://localhost:5201`
- Swagger on `http://localhost:5201/swagger`
- Elasticsearch on `http://localhost:9200`
- Kibana on `http://localhost:5601`

### Backend and Elasticsearch only (no Kibana):

```bash
pnpm compose up elasticsearch dsaster-search --build
```

### Only Elasticsearch, then run the backend locally for development:

```bash
docker compose up elasticsearch
```

In another terminal:

```bash
ELASTICSEARCH_URL=http://localhost:9200 pnpm dev
```

### To stop everything:

```bash
docker compose down
```

Add `-v` to also remove the Elasticsearch data volume:

```bash
docker compose down -v
```

## Run before commit

```bash
pnpm lint
pnpm format
pnpm test
```

## Releases

A release is a `vM.m.p` git tag pushed from `main` (`v1.4.2`, not `v1.04.2`). The tag is what starts the release pipeline, so a pushed tag is a published release: never move or reuse one, release a new version instead.

Create the tag with the bump script. It lives in the repository root and works from any folder:

```bash
../../scripts/bump.sh                # checks, menu, confirmation
../../scripts/bump.sh --minor -y     # checks only, no questions
../../scripts/bump.sh --dry-run      # only show the next version
```

Before tagging, it checks that you are on `main` with a clean working tree, level with `origin/main`, that the CI passed for that commit and that `pnpm test` and `pnpm test:e2e` pass. It needs [Git](https://git-scm.com), the [GitHub CLI](https://cli.github.com) (`gh auth login` once) and `pnpm install` run in this folder.

`--alpha` and `--beta` create pre-releases such as `v1.1.1-alpha`; `../../scripts/bump.sh --help` lists every option. What each kind of version triggers is described in "How releases are done" in the dev guidelines.

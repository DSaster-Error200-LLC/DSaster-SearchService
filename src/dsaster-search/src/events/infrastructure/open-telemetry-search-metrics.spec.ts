import {
  AggregationTemporality,
  InMemoryMetricExporter,
  MeterProvider,
  PeriodicExportingMetricReader,
} from "@opentelemetry/sdk-metrics";

import { event } from "@test/fixtures/event.fixtures.js";
import { MAX_RESULTS } from "./elasticsearch-event.repository.js";
import { InMemoryEventRepository } from "./in-memory-event.repository.js";
import { OpenTelemetrySearchMetrics } from "./open-telemetry-search-metrics.js";

describe("OpenTelemetrySearchMetrics", () => {
  let exporter: InMemoryMetricExporter;
  let reader: PeriodicExportingMetricReader;
  let provider: MeterProvider;
  let repository: InMemoryEventRepository;

  beforeEach(() => {
    exporter = new InMemoryMetricExporter(AggregationTemporality.CUMULATIVE);
    reader = new PeriodicExportingMetricReader({
      exporter,
      exportIntervalMillis: 60_000,
    });
    provider = new MeterProvider({ readers: [reader] });
    repository = new InMemoryEventRepository();
  });

  afterEach(async () => {
    await provider.shutdown();
  });

  function create(repositoryName: "elasticsearch" | "in_memory") {
    return new OpenTelemetrySearchMetrics(
      repository,
      repositoryName,
      provider.getMeter("test"),
    );
  }

  async function dataPoints(name: string) {
    await reader.forceFlush();
    const exported = exporter.getMetrics().at(-1);
    const metric = exported?.scopeMetrics
      .flatMap((scope) => scope.metrics)
      .find((candidate) => candidate.descriptor.name === name);

    return metric?.dataPoints ?? [];
  }

  it("counts the searches by outcome", async () => {
    const searchMetrics = create("in_memory");

    searchMetrics.recordSearch({
      outcome: "hits",
      queryLength: 4,
      resultCount: 2,
    });
    searchMetrics.recordSearch({
      outcome: "hits",
      queryLength: 4,
      resultCount: 1,
    });
    searchMetrics.recordSearch({
      outcome: "no_hits",
      queryLength: 4,
      resultCount: 0,
    });
    searchMetrics.recordSearch({
      outcome: "blank",
      queryLength: 0,
      resultCount: 0,
    });
    searchMetrics.recordSearch({ outcome: "error", queryLength: 4 });

    const points = await dataPoints("search.requests");
    const byOutcome = Object.fromEntries(
      points.map((point) => [String(point.attributes.outcome), point.value]),
    );

    expect(byOutcome).toEqual({ hits: 2, no_hits: 1, blank: 1, error: 1 });
  });

  it("records the results, the query length and the duration", async () => {
    create("in_memory").recordSearch({
      outcome: "hits",
      queryLength: 7,
      resultCount: 3,
      durationSeconds: 0.04,
    });

    const [results] = await dataPoints("search.results");
    const [length] = await dataPoints("search.query.length");
    const [duration] = await dataPoints("search.query.duration");

    expect(results?.value).toMatchObject({ count: 1, sum: 3 });
    expect(length?.value).toMatchObject({ count: 1, sum: 7 });
    expect(duration?.value).toMatchObject({ count: 1, sum: 0.04 });
    expect(duration?.attributes).toEqual({ repository: "in_memory" });
  });

  it("counts how many times each event was found", async () => {
    const searchMetrics = create("in_memory");
    const rock = { id: "rock-id", name: "Rock Fest" };
    const jazz = { id: "jazz-id", name: "Jazz Night" };

    searchMetrics.recordSearch({
      outcome: "hits",
      queryLength: 4,
      resultCount: 2,
      foundEvents: [rock, jazz],
    });
    searchMetrics.recordSearch({
      outcome: "hits",
      queryLength: 4,
      resultCount: 1,
      foundEvents: [rock],
    });

    const points = await dataPoints("search.events.found");
    const byEvent = Object.fromEntries(
      points.map((point) => [
        `${String(point.attributes.event_id)}|${String(point.attributes.event_name)}`,
        point.value,
      ]),
    );

    expect(byEvent).toEqual({
      "rock-id|Rock Fest": 2,
      "jazz-id|Jazz Night": 1,
    });
  });

  it("records no results for a failed search", async () => {
    create("in_memory").recordSearch({
      outcome: "error",
      queryLength: 4,
      durationSeconds: 0.5,
    });

    expect(await dataPoints("search.results")).toEqual([]);
    expect(await dataPoints("search.query.duration")).toHaveLength(1);
  });

  it("never puts the search text in an attribute", async () => {
    create("in_memory").recordSearch({
      outcome: "hits",
      queryLength: 4,
      resultCount: 1,
      durationSeconds: 0.01,
    });

    for (const name of ["search.requests", "search.query.duration"]) {
      for (const point of await dataPoints(name)) {
        expect(Object.keys(point.attributes)).not.toContain("text");
      }
    }
  });

  it("counts the searches that reached the result cap of Elasticsearch", async () => {
    const searchMetrics = create("elasticsearch");

    searchMetrics.recordSearch({
      outcome: "hits",
      queryLength: 4,
      resultCount: MAX_RESULTS,
    });
    searchMetrics.recordSearch({
      outcome: "hits",
      queryLength: 4,
      resultCount: MAX_RESULTS - 1,
    });

    const [truncated] = await dataPoints("search.results.truncated");
    expect(truncated?.value).toBe(1);
  });

  it("does not count a search of the in-memory repository as truncated", async () => {
    create("in_memory").recordSearch({
      outcome: "hits",
      queryLength: 4,
      resultCount: MAX_RESULTS,
    });

    expect(await dataPoints("search.results.truncated")).toEqual([]);
  });

  it("reports how many events are indexed when the metrics are read", async () => {
    create("in_memory");
    await repository.save(event);

    const [indexed] = await dataPoints("events.indexed");

    expect(indexed?.value).toBe(1);
  });
});

import {
  type Counter,
  type Histogram,
  type Meter,
  metrics,
} from "@opentelemetry/api";

import type { SearchMeasurement } from "@app/events/application/models/search-measurement.js";
import { EventRepository } from "@app/events/application/ports/event.repository.js";
import { SearchMetrics } from "@app/events/application/ports/search-metrics.js";
import { MAX_RESULTS } from "./elasticsearch-event.repository.js";

export class OpenTelemetrySearchMetrics implements SearchMetrics {
  private readonly requests: Counter;
  private readonly results: Histogram;
  private readonly queryDuration: Histogram;
  private readonly truncated: Counter;
  private readonly queryLength: Histogram;
  private readonly foundEvents: Counter;

  constructor(
    events: EventRepository,
    private readonly repository: "elasticsearch" | "in_memory",
    meter: Meter = metrics.getMeter("dsaster-search"),
  ) {
    this.requests = meter.createCounter("search.requests", {
      description: "Searches, by outcome",
    });
    this.results = meter.createHistogram("search.results", {
      description: "Events returned by a search",
      advice: {
        explicitBucketBoundaries: [0, 1, 5, 10, 25, 50, 100, 1000, 10000],
      },
    });
    this.queryDuration = meter.createHistogram("search.query.duration", {
      description: "Time spent searching the events",
      unit: "s",
      advice: {
        explicitBucketBoundaries: [
          0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10,
        ],
      },
    });
    this.truncated = meter.createCounter("search.results.truncated", {
      description: "Searches that reached the result cap",
    });
    this.queryLength = meter.createHistogram("search.query.length", {
      description: "Characters in the trimmed search text",
    });
    this.foundEvents = meter.createCounter("search.events.found", {
      description: "Times each event was returned by a search",
    });

    meter
      .createObservableGauge("events.indexed", {
        description: "Events in the index",
      })
      .addCallback(async (observation) => {
        observation.observe(await events.count());
      });
  }

  recordSearch(measurement: SearchMeasurement): void {
    const { outcome, queryLength, resultCount, foundEvents, durationSeconds } =
      measurement;

    this.requests.add(1, { outcome });
    this.queryLength.record(queryLength);

    if (resultCount !== undefined) {
      this.results.record(resultCount);

      if (this.repository === "elasticsearch" && resultCount >= MAX_RESULTS) {
        this.truncated.add(1);
      }
    }

    for (const event of foundEvents ?? []) {
      this.foundEvents.add(1, { event_id: event.id, event_name: event.name });
    }

    if (durationSeconds !== undefined) {
      this.queryDuration.record(durationSeconds, {
        repository: this.repository,
      });
    }
  }
}

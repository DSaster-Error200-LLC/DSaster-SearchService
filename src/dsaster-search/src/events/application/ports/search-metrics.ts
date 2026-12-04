import type { SearchMeasurement } from "@app/events/application/models/search-measurement.js";

export abstract class SearchMetrics {
  /** Records one search. The search text is never part of a measurement. */
  abstract recordSearch(measurement: SearchMeasurement): void;
}

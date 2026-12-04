import type { SearchMeasurement } from "@app/events/application/models/search-measurement.js";
import type { SearchMetrics } from "@app/events/application/ports/search-metrics.js";

export class InMemorySearchMetrics implements SearchMetrics {
  readonly measurements: SearchMeasurement[] = [];

  recordSearch(measurement: SearchMeasurement): void {
    this.measurements.push(measurement);
  }
}

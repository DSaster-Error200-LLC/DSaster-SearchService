import {
  EventPreview,
  toEventPreview,
} from "@app/events/application/models/event-preview.js";
import { EventRepository } from "@app/events/application/ports/event.repository.js";
import { SearchMetrics } from "@app/events/application/ports/search-metrics.js";
import type { Event } from "@app/events/domain/entities/event.js";

export class SearchEventsUseCase {
  constructor(
    private readonly events: EventRepository,
    private readonly metrics: SearchMetrics,
  ) {}

  async execute(name: string): Promise<EventPreview[]> {
    const text = name.trim();
    if (!text) {
      this.metrics.recordSearch({
        outcome: "blank",
        queryLength: 0,
        resultCount: 0,
      });
      return [];
    }

    const startedAt = performance.now();
    let events: Event[];
    try {
      events = await this.events.searchByName(text);
    } catch (error) {
      this.metrics.recordSearch({
        outcome: "error",
        queryLength: text.length,
        durationSeconds: secondsSince(startedAt),
      });
      throw error;
    }

    this.metrics.recordSearch({
      outcome: events.length > 0 ? "hits" : "no_hits",
      queryLength: text.length,
      resultCount: events.length,
      foundEvents: events.map(({ id, name }) => ({ id, name })),
      durationSeconds: secondsSince(startedAt),
    });
    return events.map(toEventPreview);
  }
}

function secondsSince(startedAt: number): number {
  return (performance.now() - startedAt) / 1000;
}

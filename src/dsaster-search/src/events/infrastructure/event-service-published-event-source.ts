import type { PublishedEvent } from "@app/events/application/models/published-event.js";
import { PublishedEventSource } from "@app/events/application/ports/published-event-source.js";
import { toPublishedEvent } from "./event-service-event.js";

// The largest page Event Service returns
const PAGE_SIZE = 100;

const REQUEST_TIMEOUT_MS = 10_000;

interface EventSummaryPage {
  items: { id: string }[];
  total_pages: number;
}

/**
 * Reads the published events from Event Service's public endpoints: the ids
 * from GET /api/v1/events, then each full event, with its version, from
 * GET /api/v1/events/{id}.
 */
export class EventServicePublishedEventSource implements PublishedEventSource {
  constructor(
    private readonly baseUrl: string,
    private readonly fetchFn: typeof fetch = fetch,
  ) {}

  async findAll(): Promise<PublishedEvent[]> {
    const events: PublishedEvent[] = [];
    for (const id of await this.findIds()) {
      const event = toPublishedEvent(await this.get(`/api/v1/events/${id}`));
      if (event) {
        events.push(event);
      }
    }
    return events;
  }

  private async findIds(): Promise<string[]> {
    const ids: string[] = [];
    let totalPages = 1;
    for (let page = 1; page <= totalPages; page++) {
      const result = (await this.get(
        `/api/v1/events?page=${page}&per_page=${PAGE_SIZE}`,
      )) as EventSummaryPage;
      ids.push(...result.items.map((item) => item.id));
      totalPages = result.total_pages;
    }
    return ids;
  }

  private async get(path: string): Promise<unknown> {
    const base = this.baseUrl.endsWith("/")
      ? this.baseUrl.slice(0, -1)
      : this.baseUrl;
    const url = `${base}${path}`;
    const response = await this.fetchFn(url, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    // An event that stopped being public after it was listed
    if (response.status === 404) {
      return undefined;
    }
    if (!response.ok) {
      throw new Error(`GET ${url} returned ${response.status}`);
    }
    return response.json();
  }
}

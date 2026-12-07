import type { PublishedEvent } from "@app/events/application/models/published-event.js";

/** The events Event Service has published, read from its public endpoints. */
export abstract class PublishedEventSource {
  /** Returns every published event that has not started yet. */
  abstract findAll(): Promise<PublishedEvent[]>;
}

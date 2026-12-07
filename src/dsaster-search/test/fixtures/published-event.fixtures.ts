import type { PublishedEvent } from "@app/events/application/models/published-event.js";
import { event } from "./event.fixtures.js";

export const publishedEvent: PublishedEvent = {
  id: event.id,
  version: 3,
  name: event.name,
  artist: event.artist,
  date: event.date,
  venueId: event.venueId,
};

/** publishedEvent as Event Service returns it, with fields search ignores. */
export const eventServiceEvent = {
  id: publishedEvent.id,
  version: publishedEvent.version,
  status: "Scheduled",
  name: publishedEvent.name,
  artist: publishedEvent.artist,
  tour: null,
  event_starts_at: "2026-10-10T20:00:00Z",
  venue_id: publishedEvent.venueId,
  venue_map_version: 1,
};

/** An events.lifecycle message carrying eventServiceEvent. */
export const eventLifecycleMessage = Buffer.from(
  JSON.stringify({
    type: "EventUpdated",
    event_id: eventServiceEvent.id,
    version: eventServiceEvent.version,
    occurred_at: "2026-11-25T09:14:31Z",
    event: eventServiceEvent,
  }),
);

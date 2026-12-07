import type { PublishedEvent } from "@app/events/application/models/published-event.js";
import type { Event } from "@app/events/domain/entities/event.js";
import { event } from "./event.fixtures.js";

export const venueId = "5c2e7a1d-8f3b-4e6a-9d0c-1b2a3f4e5d6c";

export const publishedEvent: PublishedEvent = {
  id: event.id,
  version: 3,
  name: event.name,
  artist: event.artist,
  date: event.date,
  venueId,
};

/** publishedEvent once stored, with the venue of venueId. */
export const syncedEvent: Event = { ...event, version: 3 };

/** The venue of venueId as Venue Service returns it. */
export const venueServiceVenue = {
  id: venueId,
  name: event.venue.name,
  description: null,
  address: "Calle Mayor 1",
  city: event.venue.location,
  country: "ES",
  latestMapVersion: 1,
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

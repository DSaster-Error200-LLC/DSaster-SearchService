import type { PublishedEvent } from "@app/events/application/models/published-event.js";

/**
 * The fields search uses of an event as Event Service returns it from
 * GET /api/v1/events/{id} and carries it in its events.lifecycle messages.
 */
export interface EventServiceEvent {
  id: string;
  version: number;
  name: string;
  artist: string;
  event_starts_at: string;
  venue_id: string;
}

/**
 * Returns the event, or undefined when a field search needs is missing or has
 * the wrong type.
 */
export function toPublishedEvent(value: unknown): PublishedEvent | undefined {
  if (!isEventServiceEvent(value)) {
    return undefined;
  }

  const date = new Date(value.event_starts_at);
  if (Number.isNaN(date.getTime())) {
    return undefined;
  }

  return {
    id: value.id,
    version: value.version,
    name: value.name,
    artist: value.artist,
    date,
    venueId: value.venue_id,
  };
}

function isEventServiceEvent(value: unknown): value is EventServiceEvent {
  if (typeof value !== "object" || value === null) {
    return false;
  }

  const event = value as Record<string, unknown>;
  return (
    typeof event.id === "string" &&
    Number.isInteger(event.version) &&
    typeof event.name === "string" &&
    typeof event.artist === "string" &&
    typeof event.event_starts_at === "string" &&
    typeof event.venue_id === "string"
  );
}

import type { Event } from "@app/events/domain/entities/event.js";
import type { VenueDocument } from "./venue-document.js";

export interface EventDocument {
  id: string;
  /** Missing in documents indexed before events had a version. */
  version?: number;
  name: string;
  artist: string;
  date: string;
  venue: VenueDocument;
}

export function toEventDocument(event: Event): EventDocument {
  return {
    id: event.id,
    version: event.version,
    name: event.name,
    artist: event.artist,
    date: event.date.toISOString(),
    venue: {
      id: event.venue.id,
      name: event.venue.name,
      location: event.venue.location,
    },
  };
}

export function toEvent(document: EventDocument): Event {
  return {
    id: document.id,
    version: document.version ?? 0,
    name: document.name,
    artist: document.artist,
    date: new Date(document.date),
    venue: {
      id: document.venue.id,
      name: document.venue.name,
      location: document.venue.location,
    },
  };
}

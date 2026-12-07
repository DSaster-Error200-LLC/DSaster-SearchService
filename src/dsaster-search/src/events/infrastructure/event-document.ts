import type { Event } from "@app/events/domain/entities/event.js";

export interface EventDocument {
  id: string;
  version: number;
  name: string;
  artist: string;
  date: string;
  venueId: string;
}

export function toEventDocument(event: Event): EventDocument {
  return {
    id: event.id,
    version: event.version,
    name: event.name,
    artist: event.artist,
    date: event.date.toISOString(),
    venueId: event.venueId,
  };
}

export function toEvent(document: EventDocument): Event {
  return {
    id: document.id,
    version: document.version,
    name: document.name,
    artist: document.artist,
    date: new Date(document.date),
    venueId: document.venueId,
  };
}

import type { Event } from "@app/events/domain/entities/event.js";

export interface EventDetails {
  readonly id: string;
  readonly name: string;
  readonly artist: string;
  readonly date: Date;
  readonly venueId: string;
}

export function toEventDetails(event: Event): EventDetails {
  return {
    id: event.id,
    name: event.name,
    artist: event.artist,
    date: event.date,
    venueId: event.venueId,
  };
}

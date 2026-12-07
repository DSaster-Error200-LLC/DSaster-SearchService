import type { Venue } from "@app/events/domain/value-objects/venue.js";

export interface Event {
  readonly id: string;
  /** The event's version in Event Service. */
  readonly version: number;
  readonly name: string;
  readonly artist: string;
  readonly date: Date;
  readonly venue: Venue;
}

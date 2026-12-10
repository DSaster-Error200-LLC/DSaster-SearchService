import type { Venue } from "@app/events/domain/value-objects/venue.js";

export interface VenueDetails {
  readonly id: string;
  readonly name: string;
  readonly location: string;
}

export function toVenueDetails(venue: Venue): VenueDetails {
  return {
    id: venue.id,
    name: venue.name,
    location: venue.location,
  };
}

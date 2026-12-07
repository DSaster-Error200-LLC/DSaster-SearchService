import type { Venue } from "@app/events/domain/value-objects/venue.js";

/** The venues of Venue Service. */
export abstract class VenueDirectory {
  /** Returns the venue with this id, or undefined when there is none. */
  abstract findById(id: string): Promise<Venue | undefined>;
}

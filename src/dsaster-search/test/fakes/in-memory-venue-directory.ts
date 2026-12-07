import { VenueDirectory } from "@app/events/application/ports/venue-directory.js";
import type { Venue } from "@app/events/domain/value-objects/venue.js";

export class InMemoryVenueDirectory implements VenueDirectory {
  constructor(private readonly venues: Record<string, Venue> = {}) {}

  findById(id: string): Promise<Venue | undefined> {
    return Promise.resolve(this.venues[id]);
  }
}

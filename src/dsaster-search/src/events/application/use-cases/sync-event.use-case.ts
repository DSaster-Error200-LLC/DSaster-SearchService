import type { PublishedEvent } from "@app/events/application/models/published-event.js";
import type { SyncOutcome } from "@app/events/application/models/sync-outcome.js";
import { EventRepository } from "@app/events/application/ports/event.repository.js";
import { VenueDirectory } from "@app/events/application/ports/venue-directory.js";

export class SyncEventUseCase {
  constructor(
    private readonly events: EventRepository,
    private readonly venues: VenueDirectory,
  ) {}

  /**
   * Stores the event with its venue's name and location, replacing the stored
   * copy, unless that copy has the same or a later version.
   */
  async execute(event: PublishedEvent): Promise<SyncOutcome> {
    const stored = await this.events.findById(event.id);
    if (stored && stored.version >= event.version) {
      return "outdated";
    }

    const venue = await this.venues.findById(event.venueId);
    if (!venue) {
      return "unknown_venue";
    }

    await this.events.save({
      id: event.id,
      version: event.version,
      name: event.name,
      artist: event.artist,
      date: event.date,
      venue: { id: venue.id, name: venue.name, location: venue.location },
    });
    return "stored";
  }
}

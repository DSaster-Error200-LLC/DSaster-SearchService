import type { PublishedEvent } from "@app/events/application/models/published-event.js";
import { EventRepository } from "@app/events/application/ports/event.repository.js";

export class SyncEventUseCase {
  constructor(private readonly events: EventRepository) {}

  /**
   * Stores the event, replacing the stored copy, unless that copy has the same
   * or a later version. Returns whether the event was stored.
   */
  async execute(event: PublishedEvent): Promise<boolean> {
    const stored = await this.events.findById(event.id);
    if (stored && stored.version >= event.version) {
      return false;
    }

    await this.events.save({
      id: event.id,
      version: event.version,
      name: event.name,
      artist: event.artist,
      date: event.date,
      venueId: event.venueId,
    });
    return true;
  }
}

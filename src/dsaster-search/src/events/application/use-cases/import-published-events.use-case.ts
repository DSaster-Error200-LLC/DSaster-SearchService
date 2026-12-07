import { PublishedEventSource } from "@app/events/application/ports/published-event-source.js";
import type { SyncEventUseCase } from "./sync-event.use-case.js";

export class ImportPublishedEventsUseCase {
  constructor(
    private readonly source: PublishedEventSource,
    private readonly syncEvent: SyncEventUseCase,
  ) {}

  /** Stores every published event that is newer than its stored copy. Returns how many were stored. */
  async execute(): Promise<number> {
    let stored = 0;
    for (const event of await this.source.findAll()) {
      if ((await this.syncEvent.execute(event)) === "stored") {
        stored++;
      }
    }
    return stored;
  }
}

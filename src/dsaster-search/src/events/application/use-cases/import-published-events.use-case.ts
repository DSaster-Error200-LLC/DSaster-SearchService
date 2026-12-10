import { PublishedEventSource } from "@app/events/application/ports/published-event-source.js";
import type { SyncEventUseCase } from "./sync-event.use-case.js";

export class ImportPublishedEventsUseCase {
  constructor(
    private readonly source: PublishedEventSource,
    private readonly syncEvent: SyncEventUseCase,
  ) {}

  /**
   * Stores every published event that is newer than its stored copy. Returns
   * how many were stored. beforeStoring runs once the published events have
   * been read, so it does not run if reading them fails.
   */
  async execute(beforeStoring?: () => Promise<void>): Promise<number> {
    const published = await this.source.findAll();
    await beforeStoring?.();

    let stored = 0;
    for (const event of published) {
      if ((await this.syncEvent.execute(event)) === "stored") {
        stored++;
      }
    }
    return stored;
  }
}

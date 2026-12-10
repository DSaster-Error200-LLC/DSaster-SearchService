import type { SyncResult } from "@app/events/application/models/sync-result.js";
import { EventRepository } from "@app/events/application/ports/event.repository.js";
import { EventSyncUnavailableError } from "@app/events/domain/errors/event-sync-unavailable.error.js";
import type { ImportPublishedEventsUseCase } from "./import-published-events.use-case.js";

export class SyncEventsUseCase {
  /** importEvents is undefined when Event Service is not configured. */
  constructor(
    private readonly events: EventRepository,
    private readonly importEvents: ImportPublishedEventsUseCase | undefined,
  ) {}

  /**
   * Replaces the stored events with the ones Event Service has published. The
   * stored events are only deleted once the published ones have been read.
   */
  async execute(): Promise<SyncResult> {
    if (!this.importEvents) {
      throw new EventSyncUnavailableError();
    }

    const stored = await this.importEvents.execute(() =>
      this.events.deleteAll(),
    );
    return { stored };
  }
}

import type { PublishedEvent } from "@app/events/application/models/published-event.js";
import { PublishedEventSource } from "@app/events/application/ports/published-event-source.js";
import { EventSyncUnavailableError } from "@app/events/domain/errors/event-sync-unavailable.error.js";
import { InMemoryEventRepository } from "@app/events/infrastructure/in-memory-event.repository.js";
import { event } from "@test/fixtures/event.fixtures.js";
import {
  publishedEvent,
  syncedEvent,
  venueId,
} from "@test/fixtures/published-event.fixtures.js";
import { InMemoryVenueDirectory } from "@test/fakes/in-memory-venue-directory.js";
import { ImportPublishedEventsUseCase } from "./import-published-events.use-case.js";
import { SyncEventUseCase } from "./sync-event.use-case.js";
import { SyncEventsUseCase } from "./sync-events.use-case.js";

const laterEvent = {
  ...event,
  id: "3d4e5f60-7182-4a93-b4c5-d6e7f8091a2b",
  name: "Jazz Night",
};

class FakePublishedEventSource implements PublishedEventSource {
  constructor(private readonly events: PublishedEvent[] | Error) {}

  findAll(): Promise<PublishedEvent[]> {
    return this.events instanceof Error
      ? Promise.reject(this.events)
      : Promise.resolve(this.events);
  }
}

describe("SyncEventsUseCase", () => {
  let repository: InMemoryEventRepository;

  beforeEach(() => {
    repository = new InMemoryEventRepository();
  });

  const syncEvents = (source: FakePublishedEventSource) =>
    new SyncEventsUseCase(
      repository,
      new ImportPublishedEventsUseCase(
        source,
        new SyncEventUseCase(
          repository,
          new InMemoryVenueDirectory({ [venueId]: event.venue }),
        ),
      ),
    );

  it("replaces the stored events with the published ones", async () => {
    await repository.save(laterEvent);

    const result = await syncEvents(
      new FakePublishedEventSource([publishedEvent]),
    ).execute();

    expect(result).toEqual({ stored: 1 });
    expect(await repository.findAll()).toEqual([syncedEvent]);
  });

  it("keeps the stored events when the published ones cannot be read", async () => {
    await repository.save(laterEvent);

    await expect(
      syncEvents(
        new FakePublishedEventSource(new Error("Event Service is down")),
      ).execute(),
    ).rejects.toThrow("Event Service is down");

    expect(await repository.findAll()).toEqual([laterEvent]);
  });

  it("fails and keeps the stored events when Event Service is not configured", async () => {
    await repository.save(laterEvent);

    await expect(
      new SyncEventsUseCase(repository, undefined).execute(),
    ).rejects.toThrow(EventSyncUnavailableError);

    expect(await repository.findAll()).toEqual([laterEvent]);
  });
});

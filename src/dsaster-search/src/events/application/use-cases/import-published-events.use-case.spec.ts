import type { PublishedEvent } from "@app/events/application/models/published-event.js";
import { PublishedEventSource } from "@app/events/application/ports/published-event-source.js";
import { InMemoryEventRepository } from "@app/events/infrastructure/in-memory-event.repository.js";
import { event } from "@test/fixtures/event.fixtures.js";
import {
  publishedEvent,
  venueId,
} from "@test/fixtures/published-event.fixtures.js";
import { InMemoryVenueDirectory } from "@test/fakes/in-memory-venue-directory.js";
import { ImportPublishedEventsUseCase } from "./import-published-events.use-case.js";
import { SyncEventUseCase } from "./sync-event.use-case.js";

class FakePublishedEventSource implements PublishedEventSource {
  constructor(private readonly events: PublishedEvent[]) {}

  findAll(): Promise<PublishedEvent[]> {
    return Promise.resolve(this.events);
  }
}

const otherEvent: PublishedEvent = {
  ...publishedEvent,
  id: "3d4e5f60-7182-4a93-b4c5-d6e7f8091a2b",
  name: "Jazz Night",
};

describe("ImportPublishedEventsUseCase", () => {
  let repository: InMemoryEventRepository;
  let syncEvent: SyncEventUseCase;

  beforeEach(() => {
    repository = new InMemoryEventRepository();
    syncEvent = new SyncEventUseCase(
      repository,
      new InMemoryVenueDirectory({ [venueId]: event.venue }),
    );
  });

  const importEvents = (events: PublishedEvent[]) =>
    new ImportPublishedEventsUseCase(
      new FakePublishedEventSource(events),
      syncEvent,
    ).execute();

  it("stores every published event and counts them", async () => {
    expect(await importEvents([publishedEvent, otherEvent])).toBe(2);

    expect(await repository.count()).toBe(2);
  });

  it("does not count an event whose stored copy is as recent", async () => {
    await syncEvent.execute(publishedEvent);

    expect(await importEvents([publishedEvent, otherEvent])).toBe(1);
  });
});

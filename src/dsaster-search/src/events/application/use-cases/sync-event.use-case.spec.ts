import { InMemoryEventRepository } from "@app/events/infrastructure/in-memory-event.repository.js";
import { event } from "@test/fixtures/event.fixtures.js";
import {
  publishedEvent,
  syncedEvent,
  venueId,
} from "@test/fixtures/published-event.fixtures.js";
import { InMemoryVenueDirectory } from "@test/fakes/in-memory-venue-directory.js";
import { SyncEventUseCase } from "./sync-event.use-case.js";

describe("SyncEventUseCase", () => {
  let repository: InMemoryEventRepository;
  let syncEvent: SyncEventUseCase;

  beforeEach(() => {
    repository = new InMemoryEventRepository();
    syncEvent = new SyncEventUseCase(
      repository,
      new InMemoryVenueDirectory({ [venueId]: event.venue }),
    );
  });

  it("stores an event that is not stored yet, with its venue", async () => {
    expect(await syncEvent.execute(publishedEvent)).toBe("stored");

    expect(await repository.findById(publishedEvent.id)).toEqual(syncedEvent);
  });

  it("replaces the stored copy with a later version", async () => {
    await syncEvent.execute(publishedEvent);
    const renamed = {
      ...publishedEvent,
      version: publishedEvent.version + 1,
      name: "Rock Concert II",
    };

    expect(await syncEvent.execute(renamed)).toBe("stored");

    expect(await repository.findById(publishedEvent.id)).toEqual({
      ...syncedEvent,
      version: renamed.version,
      name: renamed.name,
    });
  });

  it.each([
    ["the same", 0],
    ["an earlier", -1],
  ])("keeps the stored copy over %s version", async (_, offset) => {
    await syncEvent.execute(publishedEvent);
    const older = {
      ...publishedEvent,
      version: publishedEvent.version + offset,
      name: "Old name",
    };

    expect(await syncEvent.execute(older)).toBe("outdated");

    expect(await repository.findById(publishedEvent.id)).toEqual(syncedEvent);
  });

  it("replaces an event registered through the API", async () => {
    await repository.save(event);

    expect(await syncEvent.execute(publishedEvent)).toBe("stored");
  });

  it("does not store an event whose venue Venue Service does not have", async () => {
    const unknownVenue = {
      ...publishedEvent,
      venueId: "8e7d6c5b-4a39-4281-9706-f5e4d3c2b1a0",
    };

    expect(await syncEvent.execute(unknownVenue)).toBe("unknown_venue");

    expect(await repository.count()).toBe(0);
  });
});

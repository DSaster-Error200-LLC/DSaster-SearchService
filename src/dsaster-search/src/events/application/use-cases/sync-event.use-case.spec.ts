import { InMemoryEventRepository } from "@app/events/infrastructure/in-memory-event.repository.js";
import { publishedEvent } from "@test/fixtures/published-event.fixtures.js";
import { SyncEventUseCase } from "./sync-event.use-case.js";

describe("SyncEventUseCase", () => {
  let repository: InMemoryEventRepository;
  let syncEvent: SyncEventUseCase;

  beforeEach(() => {
    repository = new InMemoryEventRepository();
    syncEvent = new SyncEventUseCase(repository);
  });

  it("stores an event that is not stored yet", async () => {
    expect(await syncEvent.execute(publishedEvent)).toBe(true);

    expect(await repository.findById(publishedEvent.id)).toEqual(
      publishedEvent,
    );
  });

  it("replaces the stored copy with a later version", async () => {
    await syncEvent.execute(publishedEvent);
    const renamed = {
      ...publishedEvent,
      version: publishedEvent.version + 1,
      name: "Rock Concert II",
    };

    expect(await syncEvent.execute(renamed)).toBe(true);

    expect(await repository.findById(publishedEvent.id)).toEqual(renamed);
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

    expect(await syncEvent.execute(older)).toBe(false);

    expect(await repository.findById(publishedEvent.id)).toEqual(
      publishedEvent,
    );
  });
});

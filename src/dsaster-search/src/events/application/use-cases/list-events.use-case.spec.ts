import { InMemoryEventRepository } from "@app/events/infrastructure/in-memory-event.repository.js";
import { event, eventDetails } from "@test/fixtures/event.fixtures.js";
import { ListEventsUseCase } from "./list-events.use-case.js";

describe("ListEventsUseCase", () => {
  let repository: InMemoryEventRepository;
  let listEvents: ListEventsUseCase;

  beforeEach(() => {
    repository = new InMemoryEventRepository();
    listEvents = new ListEventsUseCase(repository);
  });

  it("returns no events when none is stored", async () => {
    expect(await listEvents.execute()).toEqual([]);
  });

  it("returns the details of every stored event", async () => {
    await repository.save(event);

    expect(await listEvents.execute()).toEqual([eventDetails]);
  });
});

import { EventNotFoundError } from "@app/events/domain/errors/event-not-found.error.js";
import { InMemoryEventRepository } from "@app/events/infrastructure/in-memory-event.repository.js";
import { event } from "@test/fixtures/event.fixtures.js";
import { DeleteEventUseCase } from "./delete-event.use-case.js";

describe("DeleteEventUseCase", () => {
  let repository: InMemoryEventRepository;
  let deleteEvent: DeleteEventUseCase;

  beforeEach(() => {
    repository = new InMemoryEventRepository();
    deleteEvent = new DeleteEventUseCase(repository);
  });

  it("deletes an event by id", async () => {
    await repository.save(event);

    await deleteEvent.execute(event.id);

    expect(await repository.findById(event.id)).toBeUndefined();
  });

  it("rejects an id that does not exist", async () => {
    await expect(deleteEvent.execute(event.id)).rejects.toThrow(
      EventNotFoundError,
    );
  });
});

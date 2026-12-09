import { EventNotFoundError } from "@app/events/domain/errors/event-not-found.error.js";
import { EventRepository } from "@app/events/application/ports/event.repository.js";

export class DeleteEventUseCase {
  constructor(private readonly events: EventRepository) {}

  async execute(id: string): Promise<void> {
    if (!(await this.events.delete(id))) {
      throw new EventNotFoundError(id);
    }
  }
}

import {
  EventDetails,
  toEventDetails,
} from "@app/events/application/models/event-details.js";
import { EventRepository } from "@app/events/application/ports/event.repository.js";

export class ListEventsUseCase {
  constructor(private readonly events: EventRepository) {}

  /** Returns the details of every event, sorted by event date (earliest first). */
  async execute(): Promise<EventDetails[]> {
    return (await this.events.findAll()).map(toEventDetails);
  }
}

import { Test, TestingModule } from "@nestjs/testing";

import { EventRepository } from "@app/events/application/ports/event.repository.js";
import { EventsModule } from "@app/events/events.module.js";
import {
  event,
  eventDetails,
  eventId,
  eventPreview,
} from "@test/fixtures/event.fixtures.js";
import { EventsController } from "./events.controller.js";

describe("EventsController", () => {
  let controller: EventsController;
  let events: EventRepository;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [EventsModule],
    }).compile();

    controller = module.get<EventsController>(EventsController);
    events = module.get(EventRepository);
  });

  it("finds stored events as previews", async () => {
    await events.save(event);

    expect(await controller.find({ name: "rock" })).toEqual([eventPreview]);
  });

  it("returns the full event by id", async () => {
    await events.save(event);

    expect(await controller.getDetails(eventId)).toEqual(eventDetails);
  });
});

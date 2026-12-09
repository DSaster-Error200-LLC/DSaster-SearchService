import { Test, TestingModule } from "@nestjs/testing";

import { EventNotFoundError } from "@app/events/domain/errors/event-not-found.error.js";
import { EventsModule } from "@app/events/events.module.js";
import {
  eventDetails,
  eventId,
  registerEventInput,
} from "@test/fixtures/event.fixtures.js";
import { DebugController } from "./debug.controller.js";

describe("DebugController", () => {
  let controller: DebugController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [EventsModule],
    }).compile();

    controller = module.get<DebugController>(DebugController);
  });

  it("returns the full registered event", async () => {
    expect(await controller.register(eventId, registerEventInput)).toEqual(
      eventDetails,
    );
  });

  it("lists the registered events", async () => {
    await controller.register(eventId, registerEventInput);

    expect(await controller.list()).toEqual([eventDetails]);
  });

  it("deletes a registered event", async () => {
    await controller.register(eventId, registerEventInput);

    await controller.delete(eventId);

    expect(await controller.list()).toEqual([]);
  });

  it("rejects deleting an event that does not exist", async () => {
    await expect(controller.delete(eventId)).rejects.toThrow(
      EventNotFoundError,
    );
  });
});

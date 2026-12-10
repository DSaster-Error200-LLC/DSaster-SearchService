import { Test, TestingModule } from "@nestjs/testing";

import { ImportPublishedEventsUseCase } from "@app/events/application/use-cases/import-published-events.use-case.js";
import { EventNotFoundError } from "@app/events/domain/errors/event-not-found.error.js";
import { EventSyncUnavailableError } from "@app/events/domain/errors/event-sync-unavailable.error.js";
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

  it("rejects syncing when Event Service is not configured", async () => {
    await expect(controller.sync()).rejects.toThrow(EventSyncUnavailableError);
  });

  it("replaces the registered events with the published ones", async () => {
    const module = await Test.createTestingModule({ imports: [EventsModule] })
      .overrideProvider(ImportPublishedEventsUseCase)
      .useValue({
        execute: async (beforeStoring: () => Promise<void>) => {
          await beforeStoring();
          return 4;
        },
      })
      .compile();
    const debug = module.get(DebugController);
    await debug.register(eventId, registerEventInput);

    expect(await debug.sync()).toEqual({ stored: 4 });
    expect(await debug.list()).toEqual([]);
  });
});

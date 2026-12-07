import type { Consumer } from "kafkajs";

import type { PublishedEvent } from "@app/events/application/models/published-event.js";
import { ImportPublishedEventsUseCase } from "@app/events/application/use-cases/import-published-events.use-case.js";
import { SyncEventUseCase } from "@app/events/application/use-cases/sync-event.use-case.js";
import { event } from "@test/fixtures/event.fixtures.js";
import {
  eventLifecycleMessage,
  publishedEvent,
  syncedEvent,
  venueId,
} from "@test/fixtures/published-event.fixtures.js";
import { InMemoryVenueDirectory } from "@test/fakes/in-memory-venue-directory.js";
import { InMemoryEventRepository } from "./in-memory-event.repository.js";
import { KafkaEventLifecycleConsumer } from "./kafka-event-lifecycle-consumer.js";

describe("KafkaEventLifecycleConsumer", () => {
  let repository: InMemoryEventRepository;
  let findAll: ReturnType<typeof vi.fn<() => Promise<PublishedEvent[]>>>;
  let kafka: {
    connect: ReturnType<typeof vi.fn>;
    subscribe: ReturnType<typeof vi.fn>;
    run: ReturnType<typeof vi.fn>;
    disconnect: ReturnType<typeof vi.fn>;
  };
  let consumer: KafkaEventLifecycleConsumer;

  beforeEach(() => {
    repository = new InMemoryEventRepository();
    const syncEvent = new SyncEventUseCase(
      repository,
      new InMemoryVenueDirectory({ [venueId]: event.venue }),
    );
    findAll = vi.fn(() => Promise.resolve([publishedEvent]));
    kafka = {
      connect: vi.fn(),
      subscribe: vi.fn(),
      run: vi.fn(),
      disconnect: vi.fn(),
    };
    consumer = new KafkaEventLifecycleConsumer(
      kafka as unknown as Consumer,
      "events.lifecycle",
      new ImportPublishedEventsUseCase({ findAll }, syncEvent),
      syncEvent,
    );
  });

  it("loads the published events before it subscribes to the topic", async () => {
    await consumer.start();

    expect(await repository.findById(publishedEvent.id)).toEqual(syncedEvent);
    expect(kafka.subscribe).toHaveBeenCalledWith({
      topic: "events.lifecycle",
      fromBeginning: true,
    });
    expect(findAll.mock.invocationCallOrder[0]).toBeLessThan(
      kafka.subscribe.mock.invocationCallOrder[0],
    );
  });

  it("still consumes the topic when the events cannot be loaded", async () => {
    findAll.mockRejectedValue(new Error("Event Service is down"));

    await consumer.start();

    expect(kafka.run).toHaveBeenCalled();
  });

  it("stores the event a message carries", async () => {
    await consumer.handle(eventLifecycleMessage);

    expect(await repository.findById(publishedEvent.id)).toEqual(syncedEvent);
  });

  it.each([
    ["no value", null],
    ["a value that is not JSON", Buffer.from("not json")],
    ["no event", Buffer.from(JSON.stringify({ type: "EventUpdated" }))],
  ])("skips a message with %s", async (_, value) => {
    await consumer.handle(value);

    expect(await repository.count()).toBe(0);
  });

  it("disconnects when the app shuts down", async () => {
    await consumer.onApplicationShutdown();

    expect(kafka.disconnect).toHaveBeenCalled();
  });
});

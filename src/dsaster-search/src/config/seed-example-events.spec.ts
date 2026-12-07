import { InMemoryEventRepository } from "@app/events/infrastructure/in-memory-event.repository.js";
import { exampleEvents, seedExampleEvents } from "./seed-example-events.js";

describe("seedExampleEvents", () => {
  let repository: InMemoryEventRepository;

  beforeEach(() => {
    repository = new InMemoryEventRepository();
  });

  it("stores the BookingService example event", async () => {
    await seedExampleEvents(repository, {});

    expect(await repository.findById(exampleEvents[0].id)).toEqual({
      id: "11111111-1111-1111-1111-111111111111",
      version: 0,
      name: "Rock Fest 2026",
      artist: "The Rockers",
      date: new Date("2026-11-20T20:00:00Z"),
      venue: { name: "Estadio Nacional", location: "Ciudad de México" },
    });
  });

  it("stores the events in development", async () => {
    await seedExampleEvents(repository, { NODE_ENV: "development" });

    expect(await repository.searchByName("rock")).toHaveLength(1);
  });

  it("does not store any event in production", async () => {
    await seedExampleEvents(repository, { NODE_ENV: "production" });

    expect(await repository.searchByName("rock")).toEqual([]);
  });

  it("keeps an event that already exists, as in a persistent store", async () => {
    const renamed = { ...exampleEvents[0], name: "Rock Fest 2026 (edited)" };
    await repository.save(renamed);

    await seedExampleEvents(repository, {});

    expect(await repository.findById(renamed.id)).toEqual(renamed);
  });
});

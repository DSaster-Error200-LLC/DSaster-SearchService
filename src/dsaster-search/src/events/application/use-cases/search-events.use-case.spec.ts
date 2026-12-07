import { InMemoryEventRepository } from "@app/events/infrastructure/in-memory-event.repository.js";
import { event, eventPreview } from "@test/fixtures/event.fixtures.js";
import { InMemorySearchMetrics } from "@test/fakes/in-memory-search-metrics.js";
import { SearchEventsUseCase } from "./search-events.use-case.js";

describe("SearchEventsUseCase", () => {
  let repository: InMemoryEventRepository;
  let metrics: InMemorySearchMetrics;
  let searchEvents: SearchEventsUseCase;

  beforeEach(() => {
    repository = new InMemoryEventRepository();
    metrics = new InMemorySearchMetrics();
    searchEvents = new SearchEventsUseCase(repository, metrics);
  });

  it("returns no previews when nothing is registered", async () => {
    expect(await searchEvents.execute("rock")).toEqual([]);
  });

  it("returns matching events as previews with only the venue name", async () => {
    await repository.save(event);

    expect(await searchEvents.execute(" rock ")).toEqual([eventPreview]);
  });

  it("returns no previews when the name does not match", async () => {
    await repository.save(event);

    expect(await searchEvents.execute("jazz")).toEqual([]);
  });

  it("returns no previews when the name is blank", async () => {
    await repository.save(event);

    expect(await searchEvents.execute("   ")).toEqual([]);
  });

  describe("metrics", () => {
    it("records a search that found events", async () => {
      await repository.save(event);

      await searchEvents.execute(" rock ");

      const [measurement] = metrics.measurements;
      expect(metrics.measurements).toHaveLength(1);
      expect(measurement).toMatchObject({
        outcome: "hits",
        queryLength: 4,
        resultCount: 1,
        foundEvents: [{ id: event.id, name: event.name }],
      });
      expect(measurement?.durationSeconds).toBeGreaterThanOrEqual(0);
    });

    it("records a search that found nothing", async () => {
      await searchEvents.execute("jazz");

      const [measurement] = metrics.measurements;
      expect(measurement).toMatchObject({
        outcome: "no_hits",
        queryLength: 4,
        resultCount: 0,
      });
      expect(measurement?.durationSeconds).toBeGreaterThanOrEqual(0);
    });

    it("records a blank search without a duration", async () => {
      await searchEvents.execute("   ");

      expect(metrics.measurements).toEqual([
        { outcome: "blank", queryLength: 0, resultCount: 0 },
      ]);
    });

    it("records a failed search and still fails", async () => {
      const failure = new Error("store unavailable");
      vi.spyOn(repository, "searchByName").mockRejectedValue(failure);

      await expect(searchEvents.execute("rock")).rejects.toBe(failure);

      const [measurement] = metrics.measurements;
      expect(measurement).toMatchObject({ outcome: "error", queryLength: 4 });
      expect(measurement).not.toHaveProperty("resultCount");
      expect(measurement?.durationSeconds).toBeGreaterThanOrEqual(0);
    });
  });
});

import { errors } from "@elastic/elasticsearch";
import type { Client } from "@elastic/elasticsearch";

import { event } from "@test/fixtures/event.fixtures.js";
import {
  ElasticsearchEventRepository,
  EVENTS_INDEX,
} from "./elasticsearch-event.repository.js";
import { toEventDocument } from "./event-document.js";

function createFakeClient() {
  return {
    indices: { exists: vi.fn(), create: vi.fn() },
    index: vi.fn(),
    count: vi.fn(),
    get: vi.fn(),
    delete: vi.fn(),
    deleteByQuery: vi.fn(),
    search: vi.fn(),
    close: vi.fn(),
  };
}

function responseError(type: string): errors.ResponseError {
  return new errors.ResponseError({
    body: { error: { type } },
    statusCode: 400,
  } as never);
}

const document = toEventDocument(event);

describe("ElasticsearchEventRepository", () => {
  let client: ReturnType<typeof createFakeClient>;
  let repository: ElasticsearchEventRepository;

  beforeEach(() => {
    client = createFakeClient();
    repository = new ElasticsearchEventRepository(client as unknown as Client);
  });

  describe("onModuleInit", () => {
    it("creates the events index when it does not exist", async () => {
      client.indices.exists.mockResolvedValue(false);

      await repository.onModuleInit();

      expect(client.indices.create).toHaveBeenCalledWith(
        expect.objectContaining({ index: EVENTS_INDEX }),
      );
    });

    it("keeps the events index when it already exists", async () => {
      client.indices.exists.mockResolvedValue(true);

      await repository.onModuleInit();

      expect(client.indices.create).not.toHaveBeenCalled();
    });

    it("ignores an index created by another instance in the meantime", async () => {
      client.indices.exists.mockResolvedValue(false);
      client.indices.create.mockRejectedValue(
        responseError("resource_already_exists_exception"),
      );

      await expect(repository.onModuleInit()).resolves.toBeUndefined();
    });

    it("fails when the index cannot be created", async () => {
      const error = responseError("illegal_argument_exception");
      client.indices.exists.mockResolvedValue(false);
      client.indices.create.mockRejectedValue(error);

      await expect(repository.onModuleInit()).rejects.toBe(error);
    });
  });

  it("closes the client on shutdown", async () => {
    await repository.onModuleDestroy();

    expect(client.close).toHaveBeenCalled();
  });

  it("indexes an event under its id and waits until searches can see it", async () => {
    await repository.save(event);

    expect(client.index).toHaveBeenCalledWith(
      expect.objectContaining({
        index: EVENTS_INDEX,
        id: event.id,
        document: expect.objectContaining({
          id: event.id,
          version: event.version,
          name: event.name,
          date: event.date.toISOString(),
          venue: event.venue,
        }) as unknown,
        refresh: "wait_for",
      }),
    );
  });

  it("counts the events of the index", async () => {
    client.count.mockResolvedValue({ count: 3 });

    expect(await repository.count()).toBe(3);
    expect(client.count).toHaveBeenCalledWith({ index: EVENTS_INDEX });
  });

  it("finds a saved event by id", async () => {
    client.get.mockResolvedValue({ found: true, _source: document });

    expect(await repository.findById(event.id)).toEqual(event);
    expect(client.get).toHaveBeenCalledWith(
      { index: EVENTS_INDEX, id: event.id },
      { ignore: [404] },
    );
  });

  it("returns undefined for an id that was never saved", async () => {
    client.get.mockResolvedValue({ found: false });

    expect(await repository.findById(event.id)).toBeUndefined();
  });

  it("finds every event, sorted by date and then by id", async () => {
    client.search.mockResolvedValue({
      hits: { hits: [{ _source: document }] },
    });

    expect(await repository.findAll()).toEqual([event]);
    expect(client.search).toHaveBeenCalledWith(
      expect.objectContaining({
        index: EVENTS_INDEX,
        query: { match_all: {} },
        sort: [{ date: "asc" }, { id: "asc" }],
      }),
    );
  });

  it("deletes an event by id and waits until searches stop seeing it", async () => {
    client.delete.mockResolvedValue({ result: "deleted" });

    expect(await repository.delete(event.id)).toBe(true);
    expect(client.delete).toHaveBeenCalledWith(
      { index: EVENTS_INDEX, id: event.id, refresh: "wait_for" },
      { ignore: [404] },
    );
  });

  it("deletes every event and waits until searches stop seeing them", async () => {
    await repository.deleteAll();

    expect(client.deleteByQuery).toHaveBeenCalledWith({
      index: EVENTS_INDEX,
      query: { match_all: {} },
      conflicts: "proceed",
      refresh: true,
    });
  });

  it("reports that there was no event to delete", async () => {
    client.delete.mockResolvedValue({ result: "not_found" });

    expect(await repository.delete(event.id)).toBe(false);
  });

  it("searches events whose name contains the text, ignoring case", async () => {
    client.search.mockResolvedValue({
      hits: { hits: [{ _source: document }] },
    });

    expect(await repository.searchByName("ROCK")).toEqual([event]);
    expect(client.search).toHaveBeenCalledWith(
      expect.objectContaining({
        index: EVENTS_INDEX,
        query: {
          wildcard: { name: { value: "*ROCK*", case_insensitive: true } },
        },
        sort: [{ date: "asc" }, { id: "asc" }],
      }),
    );
  });

  it("matches wildcard characters in the text literally", async () => {
    client.search.mockResolvedValue({ hits: { hits: [] } });

    await repository.searchByName(String.raw`a*b?c\d`);

    expect(client.search).toHaveBeenCalledWith(
      expect.objectContaining({
        query: {
          wildcard: {
            name: {
              value: String.raw`*a\*b\?c\\d*`,
              case_insensitive: true,
            },
          },
        },
      }),
    );
  });
});

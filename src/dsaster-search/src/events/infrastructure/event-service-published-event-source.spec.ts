import {
  eventServiceEvent,
  publishedEvent,
} from "@test/fixtures/published-event.fixtures.js";
import { EventServicePublishedEventSource } from "./event-service-published-event-source.js";

const baseUrl = "https://events.example/aura/";

const otherEvent = {
  ...eventServiceEvent,
  id: "3d4e5f60-7182-4a93-b4c5-d6e7f8091a2b",
};

function respond(responses: Record<string, unknown>): typeof fetch {
  return (input) => {
    const url = input as string;
    return Promise.resolve(
      url in responses
        ? Response.json(responses[url])
        : new Response(null, { status: 404 }),
    );
  };
}

describe("EventServicePublishedEventSource", () => {
  it("reads every page of the list, then each full event", async () => {
    const fetchFn = respond({
      [`${baseUrl}api/v1/events?page=1&per_page=100`]: {
        items: [{ id: eventServiceEvent.id }],
        total_pages: 2,
      },
      [`${baseUrl}api/v1/events?page=2&per_page=100`]: {
        items: [{ id: otherEvent.id }],
        total_pages: 2,
      },
      [`${baseUrl}api/v1/events/${eventServiceEvent.id}`]: eventServiceEvent,
      [`${baseUrl}api/v1/events/${otherEvent.id}`]: otherEvent,
    });
    const source = new EventServicePublishedEventSource(baseUrl, fetchFn);

    expect(await source.findAll()).toEqual([
      publishedEvent,
      { ...publishedEvent, id: otherEvent.id },
    ]);
  });

  it("skips an event that is no longer public", async () => {
    const fetchFn = respond({
      [`${baseUrl}api/v1/events?page=1&per_page=100`]: {
        items: [{ id: eventServiceEvent.id }, { id: otherEvent.id }],
        total_pages: 1,
      },
      [`${baseUrl}api/v1/events/${eventServiceEvent.id}`]: eventServiceEvent,
    });
    const source = new EventServicePublishedEventSource(baseUrl, fetchFn);

    expect(await source.findAll()).toEqual([publishedEvent]);
  });

  it("fails when Event Service answers with an error", async () => {
    const fetchFn: typeof fetch = () =>
      Promise.resolve(new Response(null, { status: 503 }));
    const source = new EventServicePublishedEventSource(baseUrl, fetchFn);

    await expect(source.findAll()).rejects.toThrow("returned 503");
  });
});

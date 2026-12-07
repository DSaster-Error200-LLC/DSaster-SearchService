import {
  eventServiceEvent,
  publishedEvent,
} from "@test/fixtures/published-event.fixtures.js";
import { toPublishedEvent } from "./event-service-event.js";

describe("toPublishedEvent", () => {
  it("keeps the fields search uses", () => {
    expect(toPublishedEvent(eventServiceEvent)).toEqual(publishedEvent);
  });

  it.each([
    ["is not an object", null],
    ["has no venue", { ...eventServiceEvent, venue_id: null }],
    ["has no artist", { ...eventServiceEvent, artist: undefined }],
    [
      "has a version that is not a number",
      { ...eventServiceEvent, version: "3" },
    ],
    [
      "has a start time that is not a date",
      { ...eventServiceEvent, event_starts_at: "soon" },
    ],
  ])("returns undefined for an event that %s", (_, value) => {
    expect(toPublishedEvent(value)).toBeUndefined();
  });
});

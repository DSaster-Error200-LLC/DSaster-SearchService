import { event } from "@test/fixtures/event.fixtures.js";
import {
  venueId,
  venueServiceVenue,
} from "@test/fixtures/published-event.fixtures.js";
import { VenueServiceVenueDirectory } from "./venue-service-venue-directory.js";

const baseUrl = "https://venues.example/";

function respondWith(response: Response) {
  return vi.fn<typeof fetch>(() => Promise.resolve(response));
}

describe("VenueServiceVenueDirectory", () => {
  it("returns the venue's name, and its city as the location", async () => {
    const fetchFn = respondWith(Response.json(venueServiceVenue));
    const venues = new VenueServiceVenueDirectory(baseUrl, fetchFn);

    expect(await venues.findById(venueId)).toEqual(event.venue);
    expect(fetchFn).toHaveBeenCalledWith(
      `https://venues.example/venues/${venueId}`,
      expect.anything(),
    );
  });

  it("returns undefined for a venue that does not exist", async () => {
    const fetchFn = respondWith(new Response(null, { status: 404 }));
    const venues = new VenueServiceVenueDirectory(baseUrl, fetchFn);

    expect(await venues.findById(venueId)).toBeUndefined();
  });

  it("fails when Venue Service answers with an error", async () => {
    const fetchFn = respondWith(new Response(null, { status: 401 }));
    const venues = new VenueServiceVenueDirectory(baseUrl, fetchFn);

    await expect(venues.findById(venueId)).rejects.toThrow("returned 401");
  });

  it("fails when the venue has no name or city", async () => {
    const fetchFn = respondWith(
      Response.json({ ...venueServiceVenue, city: undefined }),
    );
    const venues = new VenueServiceVenueDirectory(baseUrl, fetchFn);

    await expect(venues.findById(venueId)).rejects.toThrow(
      "without name or city",
    );
  });
});

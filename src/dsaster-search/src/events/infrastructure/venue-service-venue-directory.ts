import { VenueDirectory } from "@app/events/application/ports/venue-directory.js";
import type { Venue } from "@app/events/domain/value-objects/venue.js";

const REQUEST_TIMEOUT_MS = 10_000;

/**
 * Reads venues from Venue Service's GET /venues/{id}: the venue's name, and
 * its city as the location.
 */
export class VenueServiceVenueDirectory implements VenueDirectory {
  constructor(
    private readonly baseUrl: string,
    private readonly fetchFn: typeof fetch = fetch,
  ) {}

  async findById(id: string): Promise<Venue | undefined> {
    const base = this.baseUrl.endsWith("/")
      ? this.baseUrl.slice(0, -1)
      : this.baseUrl;
    const url = `${base}/venues/${encodeURIComponent(id)}`;
    const response = await this.fetchFn(url, {
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (response.status === 404) {
      return undefined;
    }
    if (!response.ok) {
      throw new Error(`GET ${url} returned ${response.status}`);
    }

    const venue = (await response.json()) as { name?: unknown; city?: unknown };
    if (typeof venue.name !== "string" || typeof venue.city !== "string") {
      throw new Error(`GET ${url} returned a venue without name or city`);
    }
    return { id, name: venue.name, location: venue.city };
  }
}

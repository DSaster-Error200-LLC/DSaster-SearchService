import type { EventDetails } from "@app/events/application/models/event-details.js";
import type { EventPreview } from "@app/events/application/models/event-preview.js";
import type { Event } from "@app/events/domain/entities/event.js";

export const eventId = "0b6f8f5e-6c1d-4a51-9a53-2f8f4f0d1c11";
export const venueId = "5c2e7a1d-8f3b-4e6a-9d0c-1b2a3f4e5d6c";

export const event: Event = {
  id: eventId,
  version: 0,
  name: "Rock Concert",
  artist: "The Example Band",
  date: new Date("2026-10-10T20:00:00Z"),
  venue: { id: venueId, name: "Central Arena", location: "Madrid" },
};

export const eventDetails: EventDetails = {
  id: event.id,
  name: event.name,
  artist: event.artist,
  date: event.date,
  venue: event.venue,
};

export const eventPreview: EventPreview = {
  id: event.id,
  name: event.name,
  artist: event.artist,
  date: event.date,
  venueName: event.venue.name,
};

export const registerEventInput = {
  name: event.name,
  artist: event.artist,
  date: event.date,
  venue: event.venue,
};

export const registerEventBody = {
  ...registerEventInput,
  date: "2026-10-10T20:00:00Z",
};

export const eventJson = {
  ...eventDetails,
  date: event.date.toISOString(),
};

export const eventPreviewJson = {
  ...eventPreview,
  date: event.date.toISOString(),
};

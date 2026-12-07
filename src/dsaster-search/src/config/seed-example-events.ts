import { EventRepository } from "@app/events/application/ports/event.repository.js";
import type { Event } from "@app/events/domain/entities/event.js";

/** The example event BookingService seeds, so search and booking agree on it. */
export const exampleEvents: readonly Event[] = [
  {
    id: "11111111-1111-1111-1111-111111111111",
    version: 0,
    name: "Rock Fest 2026",
    artist: "The Rockers",
    date: new Date("2026-11-20T20:00:00Z"),
    venue: { name: "Estadio Nacional", location: "Ciudad de México" },
  },
];

/**
 * Stores the example events unless the app runs in production. An event that
 * already exists, as in a persistent store, is left as it is.
 */
export async function seedExampleEvents(
  events: EventRepository,
  env: NodeJS.ProcessEnv = process.env,
): Promise<void> {
  if (env.NODE_ENV === "production") {
    return;
  }

  for (const event of exampleEvents) {
    if (!(await events.findById(event.id))) {
      await events.save(event);
    }
  }
}

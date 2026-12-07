/**
 * `outdated`: the stored copy has the same or a later version.
 * `unknown_venue`: Venue Service has no venue with the event's venue id.
 */
export type SyncOutcome = "stored" | "outdated" | "unknown_venue";

export class EventSyncUnavailableError extends Error {
  constructor() {
    super("Event sync is not configured: KAFKA_BROKERS is not set");
    this.name = "EventSyncUnavailableError";
  }
}

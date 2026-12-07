export interface KafkaConfig {
  readonly brokers: string[];
  readonly topic: string;
  /** Event Service, where the published events are loaded from at startup. */
  readonly eventServiceUrl: string;
  /** Venue Service, where each event's venue name and location come from. */
  readonly venueServiceUrl: string;
}

/**
 * The settings to consume Event Service's events.lifecycle topic, or undefined
 * when KAFKA_BROKERS is not set. EVENT_SERVICE_URL and VENUE_SERVICE_URL are
 * required with it.
 */
export function getKafkaConfig(
  env: NodeJS.ProcessEnv = process.env,
): KafkaConfig | undefined {
  const brokers = (env.KAFKA_BROKERS ?? "")
    .split(",")
    .map((broker) => broker.trim())
    .filter(Boolean);
  if (brokers.length === 0) {
    return undefined;
  }

  return {
    brokers,
    topic: env.KAFKA_EVENTS_TOPIC ?? "events.lifecycle",
    eventServiceUrl: required(env, "EVENT_SERVICE_URL"),
    venueServiceUrl: required(env, "VENUE_SERVICE_URL"),
  };
}

function required(env: NodeJS.ProcessEnv, name: string): string {
  const value = env[name];
  if (!value) {
    throw new Error(`${name} is required when KAFKA_BROKERS is set`);
  }
  return value;
}

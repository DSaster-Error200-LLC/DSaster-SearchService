export interface KafkaConfig {
  readonly brokers: string[];
  readonly topic: string;
  /** Event Service, where the published events are loaded from at startup. */
  readonly eventServiceUrl: string;
}

/**
 * The settings to consume Event Service's events.lifecycle topic, or undefined
 * when KAFKA_BROKERS is not set. EVENT_SERVICE_URL is required with it.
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

  const eventServiceUrl = env.EVENT_SERVICE_URL;
  if (!eventServiceUrl) {
    throw new Error(
      "EVENT_SERVICE_URL is required when KAFKA_BROKERS is set: the events are loaded from Event Service before the messages are applied",
    );
  }

  return {
    brokers,
    topic: env.KAFKA_EVENTS_TOPIC ?? "events.lifecycle",
    eventServiceUrl,
  };
}

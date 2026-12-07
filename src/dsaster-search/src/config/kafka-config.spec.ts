import { getKafkaConfig } from "./kafka-config.js";

const services = {
  EVENT_SERVICE_URL: "https://events.example/aura",
  VENUE_SERVICE_URL: "https://venues.example",
};

describe("getKafkaConfig", () => {
  it("is undefined without KAFKA_BROKERS", () => {
    expect(getKafkaConfig({})).toBeUndefined();
  });

  it("reads the brokers, the topic and the services' URLs", () => {
    expect(
      getKafkaConfig({
        ...services,
        KAFKA_BROKERS: "kafka-1:9092, kafka-2:9092",
        KAFKA_EVENTS_TOPIC: "events.test",
      }),
    ).toEqual({
      brokers: ["kafka-1:9092", "kafka-2:9092"],
      topic: "events.test",
      eventServiceUrl: "https://events.example/aura",
      venueServiceUrl: "https://venues.example",
    });
  });

  it("uses the events.lifecycle topic by default", () => {
    expect(
      getKafkaConfig({ ...services, KAFKA_BROKERS: "kafka:9092" })?.topic,
    ).toBe("events.lifecycle");
  });

  it.each(["EVENT_SERVICE_URL", "VENUE_SERVICE_URL"])(
    "requires %s with KAFKA_BROKERS",
    (name) => {
      expect(() =>
        getKafkaConfig({
          ...services,
          KAFKA_BROKERS: "kafka:9092",
          [name]: undefined,
        }),
      ).toThrow(`${name} is required`);
    },
  );
});

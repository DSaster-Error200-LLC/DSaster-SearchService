import { getKafkaConfig } from "./kafka-config.js";

describe("getKafkaConfig", () => {
  it("is undefined without KAFKA_BROKERS", () => {
    expect(getKafkaConfig({})).toBeUndefined();
  });

  it("reads the brokers, the topic and Event Service's URL", () => {
    expect(
      getKafkaConfig({
        KAFKA_BROKERS: "kafka-1:9092, kafka-2:9092",
        KAFKA_EVENTS_TOPIC: "events.test",
        EVENT_SERVICE_URL: "https://events.example/aura",
      }),
    ).toEqual({
      brokers: ["kafka-1:9092", "kafka-2:9092"],
      topic: "events.test",
      eventServiceUrl: "https://events.example/aura",
    });
  });

  it("uses the events.lifecycle topic by default", () => {
    expect(
      getKafkaConfig({
        KAFKA_BROKERS: "kafka:9092",
        EVENT_SERVICE_URL: "https://events.example/aura",
      })?.topic,
    ).toBe("events.lifecycle");
  });

  it("requires EVENT_SERVICE_URL with KAFKA_BROKERS", () => {
    expect(() => getKafkaConfig({ KAFKA_BROKERS: "kafka:9092" })).toThrow(
      "EVENT_SERVICE_URL is required",
    );
  });
});

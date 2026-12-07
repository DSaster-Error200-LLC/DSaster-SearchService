import { Logger } from "@nestjs/common";

import { Kafka, logLevel, type Consumer, type LogEntry } from "kafkajs";

// The group Event Service's contract assigns to Search Service
export const CONSUMER_GROUP = "search-service";

/** A consumer of the search-service group that logs warnings and errors through Nest. */
export function createKafkaConsumer(brokers: string[]): Consumer {
  return new Kafka({
    clientId: "dsaster-search",
    brokers,
    logLevel: logLevel.WARN,
    logCreator: () => logToNest,
  }).consumer({ groupId: CONSUMER_GROUP });
}

function logToNest({ namespace, level, log }: LogEntry): void {
  const logger = new Logger(`Kafka ${namespace}`);
  const message = log.error
    ? `${log.message}: ${String(log.error)}`
    : log.message;
  if (level === logLevel.ERROR) {
    logger.error(message);
  } else {
    logger.warn(message);
  }
}

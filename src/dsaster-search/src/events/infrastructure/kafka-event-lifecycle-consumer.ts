import {
  Logger,
  type OnApplicationBootstrap,
  type OnApplicationShutdown,
} from "@nestjs/common";

import type { Consumer } from "kafkajs";

import type { ImportPublishedEventsUseCase } from "@app/events/application/use-cases/import-published-events.use-case.js";
import type { SyncEventUseCase } from "@app/events/application/use-cases/sync-event.use-case.js";
import { toPublishedEvent } from "./event-service-event.js";

/**
 * Keeps the stored events in step with Event Service: at startup it loads the
 * published events, then applies each events.lifecycle message. Every message
 * carries the full event, so both message types are an upsert, and a message
 * whose version is not newer than the stored copy is skipped. The venue's name
 * and location come from Venue Service.
 */
export class KafkaEventLifecycleConsumer
  implements OnApplicationBootstrap, OnApplicationShutdown
{
  private readonly logger = new Logger(KafkaEventLifecycleConsumer.name);

  constructor(
    private readonly consumer: Consumer,
    private readonly topic: string,
    private readonly importEvents: ImportPublishedEventsUseCase,
    private readonly syncEvent: SyncEventUseCase,
  ) {}

  /** Starts in the background, so the app serves requests meanwhile. */
  onApplicationBootstrap(): void {
    this.start().catch((error: unknown) => {
      this.logger.error(`Could not consume ${this.topic}: ${String(error)}`);
    });
  }

  async onApplicationShutdown(): Promise<void> {
    await this.consumer.disconnect();
  }

  async start(): Promise<void> {
    try {
      const stored = await this.importEvents.execute();
      this.logger.log(`Loaded ${stored} events from Event Service`);
    } catch (error) {
      // The messages still arrive; the next start loads the events again
      this.logger.error(
        `Could not load the events from Event Service: ${String(error)}`,
      );
    }

    await this.consumer.connect();
    // The first time the group starts, read the whole retention period
    await this.consumer.subscribe({ topic: this.topic, fromBeginning: true });
    await this.consumer.run({
      eachMessage: ({ message }) => this.handle(message.value),
    });
  }

  async handle(value: Buffer | null): Promise<void> {
    const event = toPublishedEvent(readEvent(value));
    if (!event) {
      this.logger.warn(
        `Skipped a message of ${this.topic} without a valid event`,
      );
      return;
    }

    const outcome = await this.syncEvent.execute(event);
    if (outcome === "stored") {
      this.logger.debug(`Stored event ${event.id} at version ${event.version}`);
    } else if (outcome === "unknown_venue") {
      this.logger.warn(
        `Skipped event ${event.id}: Venue Service has no venue ${event.venueId}`,
      );
    }
  }
}

function readEvent(value: Buffer | null): unknown {
  try {
    return (JSON.parse(value?.toString() ?? "") as { event?: unknown }).event;
  } catch {
    return undefined;
  }
}

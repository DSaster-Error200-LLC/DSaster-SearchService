import { Module } from "@nestjs/common";

import { getKafkaConfig } from "@app/config/kafka-config.js";

import { EventRepository } from "./application/ports/event.repository.js";
import { SearchMetrics } from "./application/ports/search-metrics.js";
import { DeleteEventUseCase } from "./application/use-cases/delete-event.use-case.js";
import { GetEventUseCase } from "./application/use-cases/get-event.use-case.js";
import { ImportPublishedEventsUseCase } from "./application/use-cases/import-published-events.use-case.js";
import { ListEventsUseCase } from "./application/use-cases/list-events.use-case.js";
import { RegisterEventUseCase } from "./application/use-cases/register-event.use-case.js";
import { SearchEventsUseCase } from "./application/use-cases/search-events.use-case.js";
import { SyncEventUseCase } from "./application/use-cases/sync-event.use-case.js";
import { createEventRepository } from "./infrastructure/create-event-repository.js";
import { createKafkaConsumer } from "./infrastructure/create-kafka-consumer.js";
import { ElasticsearchEventRepository } from "./infrastructure/elasticsearch-event.repository.js";
import { EventServicePublishedEventSource } from "./infrastructure/event-service-published-event-source.js";
import { KafkaEventLifecycleConsumer } from "./infrastructure/kafka-event-lifecycle-consumer.js";
import { VenueServiceVenueDirectory } from "./infrastructure/venue-service-venue-directory.js";
import { OpenTelemetrySearchMetrics } from "./infrastructure/open-telemetry-search-metrics.js";
import { DebugController } from "./presentation/controllers/debug.controller.js";
import { EventsController } from "./presentation/controllers/events.controller.js";

@Module({
  controllers: [EventsController, DebugController],
  providers: [
    { provide: EventRepository, useFactory: () => createEventRepository() },
    {
      provide: SearchMetrics,
      useFactory: (events: EventRepository) =>
        new OpenTelemetrySearchMetrics(
          events,
          events instanceof ElasticsearchEventRepository
            ? "elasticsearch"
            : "in_memory",
        ),
      inject: [EventRepository],
    },
    {
      provide: SearchEventsUseCase,
      useFactory: (events: EventRepository, metrics: SearchMetrics) =>
        new SearchEventsUseCase(events, metrics),
      inject: [EventRepository, SearchMetrics],
    },
    {
      provide: RegisterEventUseCase,
      useFactory: (events: EventRepository) => new RegisterEventUseCase(events),
      inject: [EventRepository],
    },
    {
      provide: DeleteEventUseCase,
      useFactory: (events: EventRepository) => new DeleteEventUseCase(events),
      inject: [EventRepository],
    },
    {
      provide: ListEventsUseCase,
      useFactory: (events: EventRepository) => new ListEventsUseCase(events),
      inject: [EventRepository],
    },
    {
      provide: GetEventUseCase,
      useFactory: (events: EventRepository) => new GetEventUseCase(events),
      inject: [EventRepository],
    },
    {
      // Only when KAFKA_BROKERS is set
      provide: KafkaEventLifecycleConsumer,
      useFactory: (events: EventRepository) => {
        const kafka = getKafkaConfig();
        if (!kafka) {
          return undefined;
        }

        const syncEvent = new SyncEventUseCase(
          events,
          new VenueServiceVenueDirectory(kafka.venueServiceUrl),
        );
        return new KafkaEventLifecycleConsumer(
          createKafkaConsumer(kafka.brokers),
          kafka.topic,
          new ImportPublishedEventsUseCase(
            new EventServicePublishedEventSource(kafka.eventServiceUrl),
            syncEvent,
          ),
          syncEvent,
        );
      },
      inject: [EventRepository],
    },
  ],
})
export class EventsModule {}

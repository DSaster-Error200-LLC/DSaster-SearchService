import { Module } from "@nestjs/common";

import { EventRepository } from "./application/ports/event.repository.js";
import { SearchMetrics } from "./application/ports/search-metrics.js";
import { GetEventUseCase } from "./application/use-cases/get-event.use-case.js";
import { RegisterEventUseCase } from "./application/use-cases/register-event.use-case.js";
import { SearchEventsUseCase } from "./application/use-cases/search-events.use-case.js";
import { createEventRepository } from "./infrastructure/create-event-repository.js";
import { ElasticsearchEventRepository } from "./infrastructure/elasticsearch-event.repository.js";
import { OpenTelemetrySearchMetrics } from "./infrastructure/open-telemetry-search-metrics.js";
import { EventsController } from "./presentation/controllers/events.controller.js";

@Module({
  controllers: [EventsController],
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
      provide: GetEventUseCase,
      useFactory: (events: EventRepository) => new GetEventUseCase(events),
      inject: [EventRepository],
    },
  ],
})
export class EventsModule {}

import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Post,
  UseFilters,
} from "@nestjs/common";

import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiServiceUnavailableResponse,
  ApiTags,
} from "@nestjs/swagger";

import { DeleteEventUseCase } from "@app/events/application/use-cases/delete-event.use-case.js";
import { ListEventsUseCase } from "@app/events/application/use-cases/list-events.use-case.js";
import { SyncEventsUseCase } from "@app/events/application/use-cases/sync-events.use-case.js";
import { RegisterEventUseCase } from "@app/events/application/use-cases/register-event.use-case.js";
import { EventResponse } from "@app/events/presentation/dto/event.response.js";
import { SyncResponse } from "@app/events/presentation/dto/sync.response.js";
import { RegisterEventRequest } from "@app/events/presentation/dto/register-event.request.js";
import { DomainErrorsFilter } from "@app/events/presentation/filters/domain-errors.filter.js";
import { ParseGuidPipe } from "@app/events/presentation/pipes/parse-guid.pipe.js";

@Controller("debug")
@ApiTags("Debug")
@UseFilters(DomainErrorsFilter)
export class DebugController {
  constructor(
    private readonly listEvents: ListEventsUseCase,
    private readonly registerEvent: RegisterEventUseCase,
    private readonly deleteEvent: DeleteEventUseCase,
    private readonly syncEvents: SyncEventsUseCase,
  ) {}

  @Get("events")
  @ApiOperation({
    summary: "List every event",
    description:
      "Returns the details of every stored event, sorted by event date (earliest first).",
  })
  @ApiOkResponse({ type: EventResponse, isArray: true })
  list(): Promise<EventResponse[]> {
    return this.listEvents.execute();
  }

  @Post("events/:eventId")
  @ApiOperation({
    summary: "Register an event so it appears in search results",
  })
  @ApiParam({ name: "eventId", type: String, format: "uuid" })
  @ApiCreatedResponse({ type: EventResponse })
  @ApiBadRequestResponse({ description: "Invalid event id or body" })
  @ApiConflictResponse({ description: "Event id is already registered" })
  register(
    @Param("eventId", ParseGuidPipe) eventId: string,
    @Body() body: RegisterEventRequest,
  ): Promise<EventResponse> {
    return this.registerEvent.execute({ ...body, id: eventId });
  }

  @Delete("events/:eventId")
  @HttpCode(204)
  @ApiOperation({ summary: "Delete an event so it stops appearing in search" })
  @ApiParam({ name: "eventId", type: String, format: "uuid" })
  @ApiNoContentResponse({ description: "Event deleted" })
  @ApiBadRequestResponse({ description: "Invalid event id" })
  @ApiNotFoundResponse({ description: "Event not found" })
  delete(@Param("eventId", ParseGuidPipe) eventId: string): Promise<void> {
    return this.deleteEvent.execute(eventId);
  }

  @Post("sync")
  @HttpCode(200)
  @ApiOperation({
    summary: "Replace the stored events with the ones Event Service published",
    description:
      "Reads the published events from Event Service, deletes every stored event (including the ones registered by hand) and stores the published ones, without restarting the server. The stored events are kept if the published ones cannot be read.",
  })
  @ApiOkResponse({ type: SyncResponse })
  @ApiServiceUnavailableResponse({
    description: "KAFKA_BROKERS is not set, so Event Service is not configured",
  })
  sync(): Promise<SyncResponse> {
    return this.syncEvents.execute();
  }
}

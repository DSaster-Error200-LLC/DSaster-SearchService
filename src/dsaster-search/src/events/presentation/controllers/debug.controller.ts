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
  ApiTags,
} from "@nestjs/swagger";

import { DeleteEventUseCase } from "@app/events/application/use-cases/delete-event.use-case.js";
import { ListEventsUseCase } from "@app/events/application/use-cases/list-events.use-case.js";
import { RegisterEventUseCase } from "@app/events/application/use-cases/register-event.use-case.js";
import { EventResponse } from "@app/events/presentation/dto/event.response.js";
import { RegisterEventRequest } from "@app/events/presentation/dto/register-event.request.js";
import { DomainErrorsFilter } from "@app/events/presentation/filters/domain-errors.filter.js";
import { ParseGuidPipe } from "@app/events/presentation/pipes/parse-guid.pipe.js";

@Controller("debug/events")
@ApiTags("Debug")
@UseFilters(DomainErrorsFilter)
export class DebugController {
  constructor(
    private readonly listEvents: ListEventsUseCase,
    private readonly registerEvent: RegisterEventUseCase,
    private readonly deleteEvent: DeleteEventUseCase,
  ) {}

  @Get()
  @ApiOperation({
    summary: "List every event",
    description:
      "Returns the details of every stored event, sorted by event date (earliest first).",
  })
  @ApiOkResponse({ type: EventResponse, isArray: true })
  list(): Promise<EventResponse[]> {
    return this.listEvents.execute();
  }

  @Post(":eventId")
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

  @Delete(":eventId")
  @HttpCode(204)
  @ApiOperation({ summary: "Delete an event so it stops appearing in search" })
  @ApiParam({ name: "eventId", type: String, format: "uuid" })
  @ApiNoContentResponse({ description: "Event deleted" })
  @ApiBadRequestResponse({ description: "Invalid event id" })
  @ApiNotFoundResponse({ description: "Event not found" })
  delete(@Param("eventId", ParseGuidPipe) eventId: string): Promise<void> {
    return this.deleteEvent.execute(eventId);
  }
}

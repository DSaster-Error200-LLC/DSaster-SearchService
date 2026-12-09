import {
  Controller,
  Get,
  Logger,
  Param,
  Query,
  UseFilters,
} from "@nestjs/common";

import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from "@nestjs/swagger";

import { GetEventUseCase } from "@app/events/application/use-cases/get-event.use-case.js";
import { SearchEventsUseCase } from "@app/events/application/use-cases/search-events.use-case.js";
import { DomainErrorsFilter } from "@app/events/presentation/filters/domain-errors.filter.js";
import { EventPreviewResponse } from "@app/events/presentation/dto/event-preview.response.js";
import { EventResponse } from "@app/events/presentation/dto/event.response.js";
import { FindEventsQuery } from "@app/events/presentation/dto/find-events.query.js";
import { ParseGuidPipe } from "@app/events/presentation/pipes/parse-guid.pipe.js";

@Controller("events")
@ApiTags("events")
@UseFilters(DomainErrorsFilter)
export class EventsController {
  private readonly logger = new Logger(EventsController.name);

  constructor(
    private readonly searchEvents: SearchEventsUseCase,
    private readonly getEvent: GetEventUseCase,
  ) {}

  @Get()
  @ApiOperation({
    summary: "Search registered events by name",
    description:
      "Returns a preview of every registered event whose name contains the given text, sorted by event date (earliest first).",
  })
  @ApiOkResponse({
    type: EventPreviewResponse,
    isArray: true,
    description:
      "Previews of the matching events. The list is empty when no event matches or when the name contains only spaces.",
  })
  @ApiBadRequestResponse({
    description:
      "The name is missing or empty, or the request contains query parameters other than name.",
  })
  find(@Query() query: FindEventsQuery): Promise<EventPreviewResponse[]> {
    // The search text is not a metric attribute: this line is how to find the
    // most searched terms
    this.logger.debug("Search", { text: query.name.trim() });
    return this.searchEvents.execute(query.name);
  }

  @Get(":eventId")
  @ApiOperation({ summary: "Get event details by ID" })
  @ApiParam({ name: "eventId", type: String, format: "uuid" })
  @ApiOkResponse({ type: EventResponse })
  @ApiNotFoundResponse({ description: "Event not found" })
  getDetails(
    @Param("eventId", ParseGuidPipe) eventId: string,
  ): Promise<EventResponse> {
    return this.getEvent.execute(eventId);
  }
}

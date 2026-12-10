import {
  ArgumentsHost,
  Catch,
  ConflictException,
  HttpException,
  NotFoundException,
  ServiceUnavailableException,
} from "@nestjs/common";
import { BaseExceptionFilter } from "@nestjs/core";

import { EventAlreadyExistsError } from "@app/events/domain/errors/event-already-exists.error.js";
import { EventNotFoundError } from "@app/events/domain/errors/event-not-found.error.js";
import { EventSyncUnavailableError } from "@app/events/domain/errors/event-sync-unavailable.error.js";

type DomainError =
  EventAlreadyExistsError | EventNotFoundError | EventSyncUnavailableError;

export function toHttpException(error: DomainError): HttpException {
  if (error instanceof EventNotFoundError) {
    return new NotFoundException(error.message);
  }

  if (error instanceof EventSyncUnavailableError) {
    return new ServiceUnavailableException(error.message);
  }

  return new ConflictException(error.message);
}

@Catch(EventAlreadyExistsError, EventNotFoundError, EventSyncUnavailableError)
export class DomainErrorsFilter extends BaseExceptionFilter {
  catch(error: DomainError, host: ArgumentsHost): void {
    super.catch(toHttpException(error), host);
  }
}

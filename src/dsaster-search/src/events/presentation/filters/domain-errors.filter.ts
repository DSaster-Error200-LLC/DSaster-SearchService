import {
  ArgumentsHost,
  Catch,
  HttpException,
  NotFoundException,
} from "@nestjs/common";
import { BaseExceptionFilter } from "@nestjs/core";

import { EventNotFoundError } from "@app/events/domain/errors/event-not-found.error.js";

type DomainError = EventNotFoundError;

export function toHttpException(error: DomainError): HttpException {
  return new NotFoundException(error.message);
}

@Catch(EventNotFoundError)
export class DomainErrorsFilter extends BaseExceptionFilter {
  catch(error: DomainError, host: ArgumentsHost): void {
    super.catch(toHttpException(error), host);
  }
}

import { NotFoundException } from "@nestjs/common";

import { EventNotFoundError } from "@app/events/domain/errors/event-not-found.error.js";
import { eventId as id } from "@test/fixtures/event.fixtures.js";
import { toHttpException } from "./domain-errors.filter.js";

describe("toHttpException", () => {
  it("maps a missing event to 404 Not Found", () => {
    const exception = toHttpException(new EventNotFoundError(id));

    expect(exception).toBeInstanceOf(NotFoundException);
    expect(exception.message).toBe(`Event ${id} not found`);
  });
});

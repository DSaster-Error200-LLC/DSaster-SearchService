import type { ConsoleLogger } from "@nestjs/common";

export function normalizeError(reason: unknown): Error {
  return reason instanceof Error ? reason : new Error(String(reason));
}

export function logFatal(
  logger: ConsoleLogger,
  reason: unknown,
  context: string,
): void {
  const error = normalizeError(reason);
  logger.fatal(error.message, { stack: error.stack }, context);
}

export function registerProcessHandlers(logger: ConsoleLogger): void {
  let handlingFailure = false;

  const handleFailure = (reason: unknown, message: string): void => {
    if (handlingFailure) {
      return;
    }

    handlingFailure = true;
    const error = normalizeError(reason);
    logger.error(message, { stack: error.stack }, "Process");
    process.exit(1);
  };

  process.on("uncaughtException", (error) =>
    handleFailure(error, "Uncaught exception"),
  );
  process.on("unhandledRejection", (reason) =>
    handleFailure(reason, "Unhandled rejection"),
  );
}

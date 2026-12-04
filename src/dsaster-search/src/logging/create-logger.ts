import { ConsoleLogger, LOG_LEVELS } from "@nestjs/common";

export function createLogger(isProduction: boolean): ConsoleLogger {
  return new ConsoleLogger({
    json: isProduction,
    flattenParams: true,
    logLevels: [...LOG_LEVELS],
  });
}

import { type ConsoleLogger, LOG_LEVELS } from "@nestjs/common";

import { TraceContextLogger } from "./trace-context-logger.js";

export function createLogger(isProduction: boolean): ConsoleLogger {
  return new TraceContextLogger({
    json: isProduction,
    flattenParams: true,
    logLevels: [...LOG_LEVELS],
  });
}

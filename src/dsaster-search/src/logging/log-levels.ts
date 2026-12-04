import { LOG_LEVELS, type LogLevel } from "@nestjs/common";

export function getLogLevels(env: NodeJS.ProcessEnv = process.env): LogLevel[] {
  const configuredLevel = env.LOG_LEVEL;
  const level = LOG_LEVELS.find((candidate) => candidate === configuredLevel);

  if (configuredLevel && level === undefined) {
    throw new Error(
      `Invalid LOG_LEVEL "${configuredLevel}". Expected one of: ${LOG_LEVELS.join(", ")}`,
    );
  }

  return LOG_LEVELS.slice(LOG_LEVELS.indexOf(level ?? "log"));
}

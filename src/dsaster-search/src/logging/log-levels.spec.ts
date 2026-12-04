import { LOG_LEVELS } from "@nestjs/common";
import { getLogLevels } from "./log-levels.js";

describe("getLogLevels", () => {
  it("defaults to log", () => {
    expect(getLogLevels({})).toEqual(
      LOG_LEVELS.slice(LOG_LEVELS.indexOf("log")),
    );
  });

  it.each(LOG_LEVELS)("includes %s and more severe levels", (level) => {
    expect(getLogLevels({ LOG_LEVEL: level })).toEqual(
      LOG_LEVELS.slice(LOG_LEVELS.indexOf(level)),
    );
  });

  it("rejects an invalid level", () => {
    expect(() => getLogLevels({ LOG_LEVEL: "notice" })).toThrow(
      'Invalid LOG_LEVEL "notice"',
    );
  });
});

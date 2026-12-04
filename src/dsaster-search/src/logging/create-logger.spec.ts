import { createLogger } from "./create-logger.js";
import { getLogLevels } from "./log-levels.js";

describe("createLogger", () => {
  it("shows debug logs only when the configured level enables them", () => {
    const logger = createLogger(true);
    const write = vi
      .spyOn(process.stdout, "write")
      .mockImplementation(() => true);

    try {
      logger.setLogLevels(getLogLevels({}));
      logger.debug("Hidden debug record", "LoggingTest");
      expect(write).not.toHaveBeenCalled();

      logger.setLogLevels(getLogLevels({ LOG_LEVEL: "debug" }));
      logger.debug("Visible debug record", "LoggingTest");

      expect(write).toHaveBeenCalledOnce();
      expect(write.mock.calls[0]?.[0]).toContain('"level":"debug"');
      expect(write.mock.calls[0]?.[0]).toContain('"context":"LoggingTest"');
    } finally {
      write.mockRestore();
    }
  });
});

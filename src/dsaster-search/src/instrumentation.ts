// Loaded before the app with `node --import ./dist/instrumentation.js`: the
// instrumentations can only patch the modules that load after them
import { register } from "node:module";

import { getAppVersion } from "./config/app-version.js";
import { startTelemetry } from "./telemetry/start-telemetry.js";

// Lets the instrumentations patch the modules the app loads with `import`
register("@opentelemetry/instrumentation/hook.mjs", import.meta.url);

startTelemetry(getAppVersion());

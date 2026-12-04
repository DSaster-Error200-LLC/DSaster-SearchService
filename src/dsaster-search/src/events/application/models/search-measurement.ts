import type { SearchOutcome } from "./search-outcome.js";

export interface SearchMeasurement {
  readonly outcome: SearchOutcome;
  /** Characters in the trimmed search text. */
  readonly queryLength: number;
  /** Events returned, when the search answered. */
  readonly resultCount?: number;
  /** Time spent searching, when the search ran a query. */
  readonly durationSeconds?: number;
}

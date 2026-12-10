import { ApiProperty, ApiSchema } from "@nestjs/swagger";

import type { SyncResult } from "@app/events/application/models/sync-result.js";

@ApiSchema({ name: "SyncResult" })
export class SyncResponse implements SyncResult {
  @ApiProperty({
    description: "How many events were stored from Event Service",
    example: 12,
  })
  stored!: number;
}

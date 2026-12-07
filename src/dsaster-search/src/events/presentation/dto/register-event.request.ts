import { ApiProperty } from "@nestjs/swagger";

import { Type } from "class-transformer";
import { IsDate, IsNotEmpty, IsString, IsUUID } from "class-validator";

export class RegisterEventRequest {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  artist: string;

  @ApiProperty()
  @Type(() => Date)
  @IsDate()
  date: Date;

  @ApiProperty({
    format: "uuid",
    description: "Id in Venue Service of the venue hosting the event",
  })
  // Any GUID, as the event id in the path (ParseGuidPipe)
  @IsUUID("loose")
  venueId: string;
}

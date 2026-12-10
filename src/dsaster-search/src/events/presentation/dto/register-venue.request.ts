import { ApiProperty } from "@nestjs/swagger";

import { IsNotEmpty, IsString, Matches } from "class-validator";

export class RegisterVenueRequest {
  @ApiProperty({ format: "uuid" })
  @Matches(/^[0-9a-fA-F]{8}-(?:[0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}$/)
  id: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  location: string;
}

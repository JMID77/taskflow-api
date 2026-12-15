import { IsEmail } from "class-validator";
import { ApiProperty } from '@nestjs/swagger';

export class ResendVerificationDto {
  @ApiProperty({ example: 'person@example.com', format: 'email' })
  @IsEmail()
  email: string;
}
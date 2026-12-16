import { Transform } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { IsEmail } from 'class-validator';

export class CreateProjectInvitationDto {
  @ApiProperty({ example: 'member@example.com', format: 'email' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().normalize('NFC').toLowerCase() : value))
  @IsEmail()
  email: string;
}

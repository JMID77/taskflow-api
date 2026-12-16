import { Transform } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, Length, Matches, MaxLength, MinLength } from 'class-validator';

export class AcceptOrganizationInvitationDto {
  @ApiProperty({ minLength: 64, maxLength: 64, description: 'Single-use invitation token.' })
  @IsString()
  @Matches(/^[a-f0-9]{64}$/i)
  token: string;

  @ApiPropertyOptional({ example: 'Jane Doe', minLength: 5, maxLength: 100 })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(5, 100)
  displayName?: string;

  @ApiPropertyOptional({
    example: 'S3curePassword!123',
    minLength: 12,
    maxLength: 128,
    writeOnly: true,
    description: 'Required only when this email does not yet have a Taskflow account.',
  })
  @IsOptional()
  @IsString()
  @MinLength(12)
  @MaxLength(128)
  password?: string;
}

import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsOptional,
  IsString,
  Length,
  MaxLength,
  MinLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SignUpDto {
  @ApiProperty({ example: 'person@example.com', format: 'email' })
  @IsEmail()
  email: string;

  @ApiPropertyOptional({ example: 'Jane Doe', minLength: 5, maxLength: 100 })
  @IsOptional()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @Length(5, 100)
  displayName?: string;

  @ApiProperty({
    example: 'S3curePassword!123',
    minLength: 12,
    maxLength: 128,
    writeOnly: true,
  })
  @IsString()
  @MinLength(12)
  @MaxLength(128)
  password: string;
}

export class SignInDto {
  @ApiProperty({ example: 'person@example.com', format: 'email' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'S3curePassword!123', writeOnly: true })
  @IsString()
  password: string;
}

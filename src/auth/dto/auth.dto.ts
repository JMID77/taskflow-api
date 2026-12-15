import { IsEmail, IsString, MaxLength, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class SignUpDto {
  @ApiProperty({ example: 'person@example.com', format: 'email' })
  @IsEmail()
  email: string;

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
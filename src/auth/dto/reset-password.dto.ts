import { IsNotEmpty, IsString } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class ResetPasswordDto {
  @ApiProperty({ description: 'Single-use password reset token.', writeOnly: true })
  @IsString()
  @IsNotEmpty()
  token: string;

  @ApiProperty({ example: 'NewS3curePassword!123', writeOnly: true })
  @IsString()
  // Reprends ici les mêmes décorateurs que le champ `password` de SignUpDto (longueur minimale, etc.)
  password: string;
}
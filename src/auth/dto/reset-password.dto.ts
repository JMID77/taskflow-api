import { IsNotEmpty, IsString } from 'class-validator';

export class ResetPasswordDto {
  @IsString()
  @IsNotEmpty()
  token: string;

  @IsString()
  // Reprends ici les mêmes décorateurs que le champ `password` de SignUpDto (longueur minimale, etc.)
  password: string;
}
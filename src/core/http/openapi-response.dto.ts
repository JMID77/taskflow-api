import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ApiErrorResponseDto {
  @ApiProperty({ example: 400 })
  statusCode: number;

  @ApiProperty({ example: 'Bad Request' })
  error: string;

  @ApiProperty({
    oneOf: [
      { type: 'string' },
      { type: 'array', items: { type: 'string' } },
    ],
    example: ['email: email must be an email'],
  })
  message: string | string[];

  @ApiPropertyOptional({ example: 'email' })
  field?: string;
}

export class MessageResponseDto {
  @ApiProperty({ example: 'Operation completed successfully.' })
  message: string;
}

export class AuthUserResponseDto {
  @ApiProperty({ type: String, example: '42', description: 'User identifier.' })
  id: string;

  @ApiProperty({ example: 'person@example.com' })
  email: string;

  @ApiProperty({ example: true })
  emailVerified: boolean;
}

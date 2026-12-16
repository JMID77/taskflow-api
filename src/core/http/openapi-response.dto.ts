import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { UserRole, UserSystemRole } from '../../users/entities/user.entity';

export class ApiErrorResponseDto {
  @ApiProperty({ example: 400 })
  statusCode: number;

  @ApiProperty({ example: 'Bad Request' })
  error: string;

  @ApiProperty({
    oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }],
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

  @ApiProperty({ example: 'Jane Doe', nullable: true })
  displayName: string | null;

  @ApiProperty({ example: true })
  emailVerified: boolean;

  @ApiProperty({
    enum: UserRole,
    enumName: 'UserRole',
    example: UserRole.MEMBER,
  })
  role: UserRole;

  @ApiProperty({ enum: UserSystemRole, enumName: 'UserSystemRole', example: UserSystemRole.USER })
  systemRole: UserSystemRole;
}

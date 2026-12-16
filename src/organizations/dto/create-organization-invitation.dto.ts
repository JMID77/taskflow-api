import { Transform } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsIn } from 'class-validator';
import { OrganizationRole } from '../entities/organization-membership.entity';

export class CreateOrganizationInvitationDto {
  @ApiProperty({ example: 'manager@example.com', format: 'email' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim().normalize('NFC').toLowerCase() : value))
  @IsEmail()
  email: string;

  @ApiProperty({ enum: [OrganizationRole.MANAGER, OrganizationRole.MEMBER] })
  @IsIn([OrganizationRole.MANAGER, OrganizationRole.MEMBER])
  role: OrganizationRole.MANAGER | OrganizationRole.MEMBER;
}

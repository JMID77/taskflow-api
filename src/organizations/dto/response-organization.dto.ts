import { ApiProperty } from '@nestjs/swagger';
import { OrganizationRole } from '../entities/organization-membership.entity';

export class ResponseOrganizationDto {
  @ApiProperty({ type: String, example: '42' })
  id: string;

  @ApiProperty({ example: 'Acme Studio' })
  name: string;

  @ApiProperty({
    oneOf: [
      { type: 'string', enum: Object.values(OrganizationRole) },
      { type: 'string', enum: ['SYSTEM'] },
    ],
    example: OrganizationRole.OWNER,
  })
  role: OrganizationRole | 'SYSTEM';
}

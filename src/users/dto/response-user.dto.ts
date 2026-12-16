import { UserRole } from "../entities/user.entity";
import { OrganizationRole } from "../../organizations/entities/organization-membership.entity";
import { Expose } from "class-transformer";
import { ApiProperty } from '@nestjs/swagger';

export class ResponseUserDto {
    @ApiProperty({ type: String, example: '42' })
    id: number;

    @ApiProperty({ example: 'member@example.com' })
    email: string;

    @ApiProperty({ name: 'display_name', example: 'Jane Doe' })
    @Expose({name: 'display_name'})
    displayName: string;

    @ApiProperty({
        oneOf: [
            { type: 'string', enum: Object.values(OrganizationRole) },
            { type: 'string', enum: Object.values(UserRole) },
            { type: 'string', enum: ['SYSTEM'] },
        ],
        example: OrganizationRole.MEMBER,
    })
    role: OrganizationRole | UserRole | 'SYSTEM';
}
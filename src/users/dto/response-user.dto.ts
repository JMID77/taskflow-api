import { UserRole } from "../entities/user.entity";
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

    @ApiProperty({ enum: UserRole, enumName: 'UserRole', example: UserRole.MEMBER })
    role: UserRole;
}
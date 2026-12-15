import { Expose } from "class-transformer";
import { IsString, IsNotEmpty, Length, IsOptional, IsEnum } from "class-validator";
import { UserRole } from "../entities/user.entity";
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateUserDto {
    @ApiProperty({ minLength: 15, maxLength: 255, example: 'member@example.com' })
    @IsString()
    @IsNotEmpty({message: `The title is mandatory.`})
    @Length(15, 255, {message: `The email must be between 15 and 255 characters.`})
    email: string;
    
    @ApiProperty({ name: 'password_hash', minLength: 1, writeOnly: true, example: 'S3curePassword!123' })
    @Expose({name: "password_hash"})
    @IsString()
    @IsNotEmpty({message: `The password is mandatory.`})
    passwordHash: string;

    @ApiPropertyOptional({ name: 'display_name', minLength: 5, maxLength: 100, example: 'Jane Doe' })
    @IsOptional()
    @Expose({name: "display_name"})
    @IsString()
    @Length(5, 100, {message: `The display name must be between 5 and 100 characters.`})
    displayName?: string;

    @ApiProperty({ enum: UserRole, enumName: 'UserRole', example: UserRole.MEMBER })
    @IsNotEmpty({message: `The user role is mandatory.`})
    @IsEnum(UserRole, {message : `The user role must be one of these values : "ADMIN", "MEMBER", "MANAGER".`})
    role: UserRole;
}

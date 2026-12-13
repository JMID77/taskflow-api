import { Expose } from "class-transformer";
import { IsString, IsNotEmpty, Length, IsOptional, IsEnum } from "class-validator";
import { UserRole } from "../entities/user.entity";

export class CreateUserDto {
    @IsString()
    @IsNotEmpty({message: `The title is mandatory.`})
    @Length(15, 255, {message: `The email must be between 15 and 255 characters.`})
    email: string;
    
    @Expose({name: "password_hash"})
    @IsString()
    @IsNotEmpty({message: `The password is mandatory.`})
    passwordHash: string;

    @IsOptional()
    @Expose({name: "display_name"})
    @IsString()
    @Length(5, 100, {message: `The display name must be between 5 and 100 characters.`})
    displayName?: string;

    @IsNotEmpty({message: `The user role is mandatory.`})
    @IsEnum(UserRole, {message : `The user role must be one of these values : "ADMIN", "MEMBER", "MANAGER".`})
    role: UserRole;
}

import { UserRole } from "../entities/user.entity";
import { Expose } from "class-transformer";

export class ResponseUserDto {
    id: number;
    email: string;
    @Expose({name: 'display_name'})
    displayName: string;
    role: UserRole;
}
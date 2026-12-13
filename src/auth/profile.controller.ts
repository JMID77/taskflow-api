import { CurrentUser } from "@nestjs/authentication";
import { Controller, Get } from "@nestjs/common";
import { User } from "../users/entities/user.entity";
import { Can } from "@nestjs/authorization";

@Can.Anyone()
@Controller()
export class ProfileController {

    @Get('me')
    me(@CurrentUser() user: User) {
        return { id: String(user.id), email: user.email, emailVerified: user.emailVerified };
    }
}
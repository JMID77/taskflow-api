import { AuthenticationRegistry, SessionCookieProvider, SessionRecord } from "@nestjs/authentication";
import { Injectable } from "@nestjs/common";
import { User } from "../users/entities/user.entity";
import { UsersService } from "../users/users.service";

@Injectable()
export class SessionAuth extends SessionCookieProvider<User> {
  constructor(
    private readonly userService: UsersService,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this); // s'ajoute à la chaîne de la garde
  }

  validate(session: SessionRecord) {
    return this.userService.findForAuthentication(Number(session.userId));
  }
}
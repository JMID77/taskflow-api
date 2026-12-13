import { AuthenticationRegistry, SessionCookieProvider, SessionRecord } from "@nestjs/authentication";
import { Injectable } from "@nestjs/common";
import { User } from "../users/entities/user.entity";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";

@Injectable()
export class SessionAuth extends SessionCookieProvider<User> {
  constructor(
    @InjectRepository(User) private readonly usersRepo: Repository<User>,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerProvider(this); // s'ajoute à la chaîne de la garde
  }

  async validate(session: SessionRecord) {
    return await this.usersRepo.findOne({ where: { id: Number(session.userId) } });
  }
}
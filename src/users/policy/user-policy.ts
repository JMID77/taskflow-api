import { Policy, type PolicyBefore } from '@nestjs/authorization';
import { User, UserRole, UserSystemRole } from '../entities/user.entity';

@Policy()
export class UserPolicy implements PolicyBefore<User> {
  before(user: User | null) {
    if (user?.systemRole === UserSystemRole.SYSTEM) {
      return true;
    }
  }

  // Création, modification, suppression : admin seulement (via before)
  create(_user: User | null) {
    return false;
  }

  update(_user: User | null) {
    return false;
  }

  delete(_user: User | null) {
    return false;
  }

  // Route « lister / lire » : le MANAGER passe, le MEMBER est refusé (403)
  viewAll(user: User | null) {
    return user?.role === UserRole.MANAGER;
  }

  // Voir des utilisateurs de n'importe quel rôle : admin seulement (via before)
  viewAnyRole(_user: User) {
    return false;
  }

  // Un utilisateur précis : le MANAGER ne voit que les MEMBER
  view(user: User, target: User) {
    return user.role === UserRole.MANAGER && target.role === UserRole.MEMBER;
  }
}
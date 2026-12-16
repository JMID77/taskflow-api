import { Policy, type PolicyBefore } from '@nestjs/authorization';
import { Project } from '../entities/project.entity';
import { User, UserRole, UserSystemRole } from '../../users/entities/user.entity';
import { isManagerOf } from '../../auth/policy/is-manager-of.policy';


@Policy()
export class ProjectPolicy implements PolicyBefore<User> {
  // L'administrateur est un super utilisateur : il passe toutes les règles ci-dessous.
  before(user: User | null) {
    if (user?.systemRole === UserSystemRole.SYSTEM) {
      return true;
    }
  }

  // Règle de route : seuls les MANAGER créent un projet (l'admin passe par before).
  create(user: User | null) {
    return user?.role === UserRole.MANAGER;
  }

  // « Voir tous les projets » : seul l'admin, qui passe par before(). Pour les autres, le service filtre.
  viewAll(_user: User) {
    return false;
  }

  // Règles sur un projet précis : le chef de ce projet uniquement.
  view(user: User, project: Project) {
    return isManagerOf(user, project);
  }

  update(user: User, project: Project) {
    return isManagerOf(user, project);
  }

  delete(user: User, project: Project) {
    return isManagerOf(user, project);
  }

  assignManager(_user: User) {
    return false;
  }
}
import { Policy, type PolicyBefore } from '@nestjs/authorization';
import { Task } from '../entities/task.entity';
import { User, UserRole, UserSystemRole } from '../../users/entities/user.entity';
import { isProjectManager, isAssignee } from './task-rules';

@Policy()
export class TaskPolicy implements PolicyBefore<User> {
  before(user: User | null) {
    if (user?.systemRole === UserSystemRole.SYSTEM) {
      return true;
    }
  }

  // Route : seuls les MANAGER créent (l'admin passe par before). Le projet est vérifié dans le service.
  create(user: User | null) {
    return user?.role === UserRole.MANAGER;
  }

  // Toutes les tâches : seul l'admin. Pour les autres, le service filtre.
  viewAll(_user: User) {
    return false;
  }

  // Le MANAGER est limité à ses propres projets.
  useAnyProject(_user: User) {
    return false;
  }

  view(user: User, task: Task) {
    return isProjectManager(user, task) || isAssignee(user, task);
  }

  update(user: User, task: Task) {
    return isProjectManager(user, task) || isAssignee(user, task);
  }
  
  // Modifier titre, assigné et projet : le chef du projet (l'admin via before).
  // Un simple assigné ne peut modifier que le reste (statut, description, échéance).
  updateStructure(user: User, task: Task) {
    return isProjectManager(user, task);
  }

  delete(user: User, task: Task) {
    return isProjectManager(user, task);
  }
}
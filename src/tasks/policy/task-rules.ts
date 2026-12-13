import { Task } from '../entities/task.entity';
import { User, UserRole } from '../../users/entities/user.entity';
import { sameId } from '../../core/utils/same-id';

// Chef du projet de la tâche (project.manager doit être chargé)
export function isProjectManager(user: User, task: Task): boolean {
  return user.role === UserRole.MANAGER && sameId(task.project?.manager?.id, user.id);
}

// Assigné de la tâche (owner vaut null si l'utilisateur a été supprimé)
export function isAssignee(user: User, task: Task): boolean {
  return user.role === UserRole.MEMBER && sameId(task.owner?.id, user.id);
}
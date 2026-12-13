import { Project } from "../../projects/entities/project.entity";
import { User, UserRole } from "../../users/entities/user.entity";

export const isManagerOf = (user: User, project: Project) =>
  user.role === UserRole.MANAGER && String(project.managerId) === String(user.id);
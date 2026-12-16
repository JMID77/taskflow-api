import { OrganizationRole } from './organization.models';

export type ProjectId = number | string;

export interface ProjectUser {
  id: ProjectId;
  email: string;
  role: OrganizationRole;
  displayName?: string | null;
}

export interface ProjectUserResponse extends Omit<ProjectUser, 'displayName'> {
  displayName?: string | null;
  display_name?: string | null;
}

export interface Project {
  id: ProjectId;
  name: string;
  manager: ProjectUser | null;
  members?: ProjectUser[];
}

export interface ProjectResponse extends Omit<Project, 'manager' | 'members'> {
  manager: ProjectUserResponse | null;
  members?: ProjectUserResponse[];
}

export interface ProjectManagerOption extends ProjectUser {
  role: 'MANAGER';
}

export function normalizeProjectUserResponse(user: ProjectUserResponse): ProjectUser {
  const { display_name, ...projectUser } = user;
  return {
    ...projectUser,
    displayName: projectUser.displayName ?? display_name ?? null,
  };
}

export function normalizeProjectResponse(project: ProjectResponse): Project {
  return {
    ...project,
    manager: project.manager ? normalizeProjectUserResponse(project.manager) : null,
    members: project.members?.map(normalizeProjectUserResponse),
  };
}

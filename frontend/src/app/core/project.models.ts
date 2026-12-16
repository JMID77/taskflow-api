import { OrganizationRole } from './organization.models';

export type ProjectId = number | string;

export interface ProjectUser {
  id: ProjectId;
  email: string;
  role: OrganizationRole;
  displayName?: string | null;
}

export interface Project {
  id: ProjectId;
  name: string;
  manager: ProjectUser | null;
  members?: ProjectUser[];
}

export interface ProjectManagerOption extends ProjectUser {
  role: 'MANAGER';
}

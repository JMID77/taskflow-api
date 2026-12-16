import { Project, ProjectId, ProjectResponse, ProjectUser, ProjectUserResponse, normalizeProjectResponse, normalizeProjectUserResponse } from './project.models';

export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'DONE';

export interface Task {
  id: ProjectId;
  title: string;
  description: string | null;
  status: TaskStatus;
  dueDate: string | null;
  owner: ProjectUser | null;
  project: Project | null;
}

export interface TaskResponse {
  id: ProjectId;
  title: string;
  description: string | null;
  status: TaskStatus;
  dueDate?: string | null;
  due_date?: string | null;
  owner: ProjectUserResponse | null;
  project: ProjectResponse | null;
}

export interface TaskWriteRequest {
  title?: string;
  description?: string;
  status?: TaskStatus;
  due_date?: string | null;
  project_id?: number;
  owner_id?: number;
}

export function normalizeTaskResponse(task: TaskResponse): Task {
  const { due_date, ...taskResponse } = task;
  return {
    ...taskResponse,
    dueDate: task.dueDate ?? due_date ?? null,
    owner: task.owner ? normalizeProjectUserResponse(task.owner) : null,
    project: task.project ? normalizeProjectResponse(task.project) : null,
  };
}

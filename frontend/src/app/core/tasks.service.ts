import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ProjectId } from './project.models';
import { Task, TaskResponse, TaskWriteRequest, normalizeTaskResponse } from './task.models';

@Injectable({ providedIn: 'root' })
export class TasksService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = '/api/v1/tasks';

  getAll(): Observable<Task[]> {
    return this.http
      .get<TaskResponse[]>(this.apiUrl, { withCredentials: true })
      .pipe(map((tasks) => tasks.map(normalizeTaskResponse)));
  }

  getById(id: ProjectId): Observable<Task> {
    return this.http
      .get<TaskResponse>(`${this.apiUrl}/${id}`, { withCredentials: true })
      .pipe(map(normalizeTaskResponse));
  }

  create(task: TaskWriteRequest): Observable<Task> {
    return this.http
      .post<TaskResponse>(this.apiUrl, this.toRequestBody(task), { withCredentials: true })
      .pipe(map(normalizeTaskResponse));
  }

  update(id: ProjectId, task: TaskWriteRequest): Observable<Task> {
    return this.http
      .patch<TaskResponse>(`${this.apiUrl}/${id}`, this.toRequestBody(task), {
        withCredentials: true,
      })
      .pipe(map(normalizeTaskResponse));
  }

  remove(id: ProjectId): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`, { withCredentials: true });
  }

  private toRequestBody(task: TaskWriteRequest): TaskWriteRequest {
    return {
      ...(task.title === undefined ? {} : { title: task.title }),
      ...(task.description === undefined ? {} : { description: task.description }),
      ...(task.status === undefined ? {} : { status: task.status }),
      ...(task.due_date === undefined ? {} : { due_date: task.due_date }),
      ...(task.project_id === undefined ? {} : { project_id: task.project_id }),
      ...(task.owner_id === undefined ? {} : { owner_id: task.owner_id }),
    };
  }
}

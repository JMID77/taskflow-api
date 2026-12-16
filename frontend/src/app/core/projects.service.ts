import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import {
  Project,
  ProjectId,
  ProjectResponse,
  normalizeProjectResponse,
} from './project.models';

@Injectable({ providedIn: 'root' })
export class ProjectsService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = '/api/v1/projects';

  getAll(): Observable<Project[]> {
    return this.http
      .get<ProjectResponse[]>(this.apiUrl, { withCredentials: true })
      .pipe(map((projects) => projects.map(normalizeProjectResponse)));
  }

  getById(id: ProjectId): Observable<Project> {
    return this.http
      .get<ProjectResponse>(`${this.apiUrl}/${id}`, { withCredentials: true })
      .pipe(map(normalizeProjectResponse));
  }

  create(name: string, managerId?: number): Observable<Project> {
    return this.http
      .post<ProjectResponse>(this.apiUrl, this.toRequestBody(name, managerId), {
        withCredentials: true,
      })
      .pipe(map(normalizeProjectResponse));
  }

  update(id: ProjectId, name: string, managerId?: number): Observable<Project> {
    return this.http
      .patch<ProjectResponse>(`${this.apiUrl}/${id}`, this.toRequestBody(name, managerId), {
        withCredentials: true,
      })
      .pipe(map(normalizeProjectResponse));
  }

  addMember(
    id: ProjectId,
    userId: number,
  ): Observable<{ projectId: string; userId: string }> {
    return this.http.post<{ projectId: string; userId: string }>(
      `${this.apiUrl}/${id}/members`,
      { user_id: userId },
      { withCredentials: true },
    );
  }

  remove(id: ProjectId): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}`, { withCredentials: true });
  }

  private toRequestBody(name: string, managerId?: number): { name: string; manager_id?: number } {
    return {
      name,
      ...(managerId === undefined ? {} : { manager_id: managerId }),
    };
  }
}

import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { Project, ProjectId } from './project.models';

@Injectable({ providedIn: 'root' })
export class ProjectsService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = '/api/v1/projects';

  getAll(): Observable<Project[]> {
    return this.http.get<Project[]>(this.apiUrl, { withCredentials: true });
  }

  getById(id: ProjectId): Observable<Project> {
    return this.http.get<Project>(`${this.apiUrl}/${id}`, { withCredentials: true });
  }

  create(name: string, managerId?: number): Observable<Project> {
    return this.http.post<Project>(this.apiUrl, this.toRequestBody(name, managerId), {
      withCredentials: true,
    });
  }

  update(id: ProjectId, name: string, managerId?: number): Observable<Project> {
    return this.http.patch<Project>(`${this.apiUrl}/${id}`, this.toRequestBody(name, managerId), {
      withCredentials: true,
    });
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

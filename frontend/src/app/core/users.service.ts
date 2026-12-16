import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';
import { ProjectUser, ProjectUserResponse, normalizeProjectUserResponse } from './project.models';

@Injectable({ providedIn: 'root' })
export class UsersService {
  private readonly http = inject(HttpClient);

  getAll(): Observable<ProjectUser[]> {
    return this.http.get<ProjectUserResponse[]>('/api/v1/users', { withCredentials: true }).pipe(
      map((users) => users.map(normalizeProjectUserResponse)),
    );
  }
}

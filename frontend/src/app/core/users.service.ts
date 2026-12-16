import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ProjectUser } from './project.models';

@Injectable({ providedIn: 'root' })
export class UsersService {
  private readonly http = inject(HttpClient);

  getAll(): Observable<ProjectUser[]> {
    return this.http.get<ProjectUser[]>('/api/v1/users', { withCredentials: true });
  }
}

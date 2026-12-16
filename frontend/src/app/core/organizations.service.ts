import { DOCUMENT } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Observable, finalize, tap } from 'rxjs';
import { CreatedInvitation, InvitedOrganizationRole, Organization } from './organization.models';

const ACTIVE_ORGANIZATION_STORAGE_KEY = 'taskflow-active-organization';

@Injectable({ providedIn: 'root' })
export class OrganizationsService {
  private readonly http = inject(HttpClient);
  private readonly browserWindow = inject(DOCUMENT).defaultView;
  private readonly organizationsState = signal<Organization[]>([]);
  private readonly activeOrganizationIdState = signal<string | null>(
    this.readActiveOrganizationId(),
  );
  private readonly isLoadingState = signal(false);
  private readonly isLoadedState = signal(false);

  readonly organizations = this.organizationsState.asReadonly();
  readonly activeOrganizationId = this.activeOrganizationIdState.asReadonly();
  readonly activeOrganization = computed(
    () =>
      this.organizations().find(
        (organization) => organization.id === this.activeOrganizationId(),
      ) ?? null,
  );
  readonly isLoading = this.isLoadingState.asReadonly();
  readonly isLoaded = this.isLoadedState.asReadonly();

  loadAll(): Observable<Organization[]> {
    this.isLoadingState.set(true);
    return this.http.get<Organization[]>('/api/v1/organizations', { withCredentials: true }).pipe(
      tap((organizations) => {
        this.organizationsState.set(organizations);
        this.isLoadedState.set(true);
        this.restoreActiveOrganization(organizations);
      }),
      finalize(() => this.isLoadingState.set(false)),
    );
  }

  create(name: string): Observable<Organization> {
    return this.http
      .post<Organization>('/api/v1/organizations', { name }, { withCredentials: true })
      .pipe(
        tap((organization) => {
          this.organizationsState.update((organizations) => [
            ...organizations.filter((item) => item.id !== organization.id),
            organization,
          ]);
          this.isLoadedState.set(true);
          this.setActiveOrganization(organization.id);
        }),
      );
  }

  inviteOrganizationMember(
    email: string,
    role: InvitedOrganizationRole,
  ): Observable<CreatedInvitation> {
    return this.http.post<CreatedInvitation>(
      '/api/v1/organizations/invitations',
      { email, role },
      { withCredentials: true },
    );
  }

  inviteProjectMember(projectId: string, email: string): Observable<CreatedInvitation> {
    return this.http.post<CreatedInvitation>(
      `/api/v1/projects/${projectId}/invitations`,
      { email },
      { withCredentials: true },
    );
  }

  setActiveOrganization(id: string): boolean {
    if (!this.organizations().some((organization) => organization.id === id)) {
      return false;
    }

    this.activeOrganizationIdState.set(id);
    this.browserWindow?.localStorage.setItem(ACTIVE_ORGANIZATION_STORAGE_KEY, id);
    return true;
  }

  clearActiveOrganization(): void {
    this.activeOrganizationIdState.set(null);
    this.browserWindow?.localStorage.removeItem(ACTIVE_ORGANIZATION_STORAGE_KEY);
  }

  reset(): void {
    this.organizationsState.set([]);
    this.isLoadedState.set(false);
    this.clearActiveOrganization();
  }

  private restoreActiveOrganization(organizations: Organization[]): void {
    const storedId = this.readActiveOrganizationId();
    if (storedId && organizations.some((organization) => organization.id === storedId)) {
      this.activeOrganizationIdState.set(storedId);
      return;
    }

    if (organizations.length === 1) {
      this.setActiveOrganization(organizations[0].id);
      return;
    }

    this.clearActiveOrganization();
  }

  private readActiveOrganizationId(): string | null {
    return this.browserWindow?.localStorage.getItem(ACTIVE_ORGANIZATION_STORAGE_KEY) ?? null;
  }
}

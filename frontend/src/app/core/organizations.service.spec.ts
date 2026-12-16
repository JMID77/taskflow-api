import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { OrganizationsService } from './organizations.service';

describe('OrganizationsService', () => {
  let service: OrganizationsService;
  let http: HttpTestingController;

  beforeEach(() => {
    window.localStorage.removeItem('taskflow-active-organization');
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(OrganizationsService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('automatically selects the only organization returned for the account', () => {
    service.loadAll().subscribe();
    const request = http.expectOne('/api/v1/organizations');
    expect(request.request.withCredentials).toBe(true);
    request.flush([{ id: '12', name: 'Acme', role: 'OWNER' }]);

    expect(service.activeOrganization()).toEqual({
      id: '12',
      name: 'Acme',
      role: 'OWNER',
    });
    expect(window.localStorage.getItem('taskflow-active-organization')).toBe('12');
  });

  it('requires an explicit selection when several organizations are available', () => {
    service.loadAll().subscribe();
    http.expectOne('/api/v1/organizations').flush([
      { id: '12', name: 'Acme', role: 'OWNER' },
      { id: '34', name: 'Studio', role: 'MANAGER' },
    ]);

    expect(service.activeOrganization()).toBeNull();
    expect(service.setActiveOrganization('34')).toBe(true);
    expect(service.activeOrganization()?.name).toBe('Studio');
    expect(service.setActiveOrganization('999')).toBe(false);
  });

  it('selects a newly created organization and adds it to the list', () => {
    service.create('Acme').subscribe();
    const request = http.expectOne('/api/v1/organizations');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ name: 'Acme' });
    request.flush({ id: '12', name: 'Acme', role: 'OWNER' });

    expect(service.organizations()).toEqual([{ id: '12', name: 'Acme', role: 'OWNER' }]);
    expect(service.activeOrganizationId()).toBe('12');
  });

  it('sends organization and project invitations through their scoped API routes', () => {
    service.inviteOrganizationMember('manager@example.com', 'MANAGER').subscribe();
    const organizationInvite = http.expectOne('/api/v1/organizations/invitations');
    expect(organizationInvite.request.method).toBe('POST');
    expect(organizationInvite.request.withCredentials).toBe(true);
    expect(organizationInvite.request.body).toEqual({
      email: 'manager@example.com',
      role: 'MANAGER',
    });
    organizationInvite.flush({
      email: 'manager@example.com',
      role: 'MANAGER',
      expiresAt: '2026-12-22T00:00:00.000Z',
    });

    service.inviteProjectMember('42', 'member@example.com').subscribe();
    const projectInvite = http.expectOne('/api/v1/projects/42/invitations');
    expect(projectInvite.request.method).toBe('POST');
    expect(projectInvite.request.body).toEqual({ email: 'member@example.com' });
    projectInvite.flush({
      email: 'member@example.com',
      projectId: '42',
      expiresAt: '2026-12-22T00:00:00.000Z',
    });
  });
});

import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { organizationContextInterceptor } from './organization-context.interceptor';
import { OrganizationsService } from './organizations.service';

describe('organizationContextInterceptor', () => {
  let http: HttpTestingController;
  let client: HttpClient;
  let organizations: OrganizationsService;

  beforeEach(() => {
    window.localStorage.removeItem('taskflow-active-organization');
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([organizationContextInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    client = TestBed.inject(HttpClient);
    organizations = TestBed.inject(OrganizationsService);
  });

  afterEach(() => http.verify());

  it('adds the selected organization to scoped API requests', () => {
    organizations.loadAll().subscribe();
    http.expectOne('/api/v1/organizations').flush([{ id: '12', name: 'Acme', role: 'OWNER' }]);

    client.get('/api/v1/projects').subscribe();
    const request = http.expectOne('/api/v1/projects');
    expect(request.request.headers.get('x-organization-id')).toBe('12');
    request.flush([]);
  });

  it('does not scope organization discovery or public invitation acceptance', () => {
    organizations.loadAll().subscribe();
    http.expectOne('/api/v1/organizations').flush([{ id: '12', name: 'Acme', role: 'OWNER' }]);

    client.post('/api/v1/organizations/invitations/accept', { token: 'token' }).subscribe();
    const request = http.expectOne('/api/v1/organizations/invitations/accept');
    expect(request.request.headers.has('x-organization-id')).toBe(false);
    request.flush({});
  });
});

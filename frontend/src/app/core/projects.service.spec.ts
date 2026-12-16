import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ProjectsService } from './projects.service';

describe('ProjectsService', () => {
  let service: ProjectsService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ProjectsService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('uses the session cookie and maps project CRUD requests to the API contract', () => {
    service.getAll().subscribe();
    const listRequest = http.expectOne('/api/v1/projects');
    expect(listRequest.request.method).toBe('GET');
    expect(listRequest.request.withCredentials).toBe(true);
    listRequest.flush([]);

    service.getById(42).subscribe();
    const detailRequest = http.expectOne('/api/v1/projects/42');
    expect(detailRequest.request.method).toBe('GET');
    expect(detailRequest.request.withCredentials).toBe(true);
    detailRequest.flush({ id: 42, name: 'Projet alpha', manager: null });

    service.create('Projet alpha', 7).subscribe();
    const createRequest = http.expectOne('/api/v1/projects');
    expect(createRequest.request.method).toBe('POST');
    expect(createRequest.request.withCredentials).toBe(true);
    expect(createRequest.request.body).toEqual({ name: 'Projet alpha', manager_id: 7 });
    createRequest.flush({ id: 42, name: 'Projet alpha', manager: null });

    service.update(42, 'Projet bêta', 7).subscribe();
    const updateRequest = http.expectOne('/api/v1/projects/42');
    expect(updateRequest.request.method).toBe('PATCH');
    expect(updateRequest.request.withCredentials).toBe(true);
    expect(updateRequest.request.body).toEqual({ name: 'Projet bêta', manager_id: 7 });
    updateRequest.flush({ id: 42, name: 'Projet bêta', manager: null });

    service.addMember(42, 9).subscribe();
    const addMemberRequest = http.expectOne('/api/v1/projects/42/members');
    expect(addMemberRequest.request.method).toBe('POST');
    expect(addMemberRequest.request.withCredentials).toBe(true);
    expect(addMemberRequest.request.body).toEqual({ user_id: 9 });
    addMemberRequest.flush({ projectId: '42', userId: '9' });

    service.remove(42).subscribe();
    const deleteRequest = http.expectOne('/api/v1/projects/42');
    expect(deleteRequest.request.method).toBe('DELETE');
    expect(deleteRequest.request.withCredentials).toBe(true);
    deleteRequest.flush(null);
  });

  it('omits manager assignment when a manager creates a project', () => {
    service.create('Projet alpha').subscribe();

    const request = http.expectOne('/api/v1/projects');
    expect(request.request.body).toEqual({ name: 'Projet alpha' });
    request.flush({ id: 42, name: 'Projet alpha', manager: null });
  });

  it('normalizes user display names in project responses', () => {
    let response: import('./project.models').Project | undefined;
    service.getById(42).subscribe((project) => (response = project));

    http.expectOne('/api/v1/projects/42').flush({
      id: 42,
      name: 'Projet alpha',
      manager: {
        id: 7,
        email: 'manager@example.com',
        display_name: 'Project Manager',
        role: 'MANAGER',
      },
      members: [
        {
          id: 9,
          email: 'member@example.com',
          display_name: 'Project Member',
          role: 'MEMBER',
        },
      ],
    });

    expect(response?.manager?.displayName).toBe('Project Manager');
    expect(response?.members?.[0].displayName).toBe('Project Member');
  });
});

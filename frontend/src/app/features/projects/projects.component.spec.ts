import { signal } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AuthService } from '../../core/auth.service';
import { AuthUser } from '../../core/auth.models';
import { Organization, OrganizationRole } from '../../core/organization.models';
import { OrganizationsService } from '../../core/organizations.service';
import { ProjectsComponent } from './projects.component';

describe('ProjectsComponent', () => {
  let fixture: ComponentFixture<ProjectsComponent>;
  let authService: AuthService;
  let http: HttpTestingController;
  const activeOrganization = signal<Organization | null>(null);

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ProjectsComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: OrganizationsService, useValue: { activeOrganization } },
      ],
    });
    activeOrganization.set(null);
    authService = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('does not request projects for members who cannot access project management', () => {
    setOrganizationRole('MEMBER');
    authService.authenticatedUser.set(createUser('MEMBER'));
    fixture = TestBed.createComponent(ProjectsComponent);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Accès réservé');
    http.expectNone('/api/v1/projects');
    http.expectNone('/api/v1/users');
  });

  it('loads managers for an administrator and creates a project with the selected manager', () => {
    setOrganizationRole('OWNER');
    authService.authenticatedUser.set(createUser('MEMBER'));
    fixture = TestBed.createComponent(ProjectsComponent);
    fixture.detectChanges();

    const projectList = http.expectOne('/api/v1/projects');
    expect(projectList.request.withCredentials).toBe(true);
    projectList.flush([]);

    const users = http.expectOne('/api/v1/users');
    expect(users.request.withCredentials).toBe(true);
    users.flush([
      { id: 7, email: 'manager@example.com', role: 'MANAGER' },
      { id: 8, email: 'member@example.com', role: 'MEMBER' },
    ]);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const createButton = compiled.querySelector(
      '.page-heading .primary-button',
    ) as HTMLButtonElement;
    createButton.click();
    fixture.detectChanges();

    const nameInput = compiled.querySelector('#project-name') as HTMLInputElement;
    nameInput.value = 'Projet alpha';
    nameInput.dispatchEvent(new Event('input'));
    const managerSelect = compiled.querySelector('#project-manager') as HTMLSelectElement;
    managerSelect.value = managerSelect.options[1].value;
    managerSelect.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    const form = compiled.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    const createRequest = http.expectOne('/api/v1/projects');
    expect(createRequest.request.method).toBe('POST');
    expect(createRequest.request.body).toEqual({
      name: 'Projet alpha',
      manager_id: 7,
    });
    createRequest.flush({
      id: 42,
      name: 'Projet alpha',
      manager: { id: 7, email: 'manager@example.com', role: 'MANAGER' },
    });
    fixture.detectChanges();

    expect(compiled.textContent).toContain('Le projet a été créé.');
  });

  it('loads project details and requires confirmation before deletion', () => {
    setOrganizationRole('MANAGER');
    authService.authenticatedUser.set(createUser('MANAGER'));
    fixture = TestBed.createComponent(ProjectsComponent);
    fixture.detectChanges();

    const project = {
      id: '42',
      name: 'Projet alpha',
      manager: { id: '1', email: 'person@example.com', role: 'MANAGER' as const },
      members: [
        {
          id: '9',
          email: 'member@example.com',
          displayName: 'Member Example',
          role: 'MEMBER' as const,
        },
      ],
    };
    http.expectOne('/api/v1/projects').flush([project]);
    fixture.detectChanges();

    (fixture.nativeElement.querySelector('.project-open') as HTMLButtonElement).click();
    fixture.detectChanges();

    const detailRequest = http.expectOne('/api/v1/projects/42');
    expect(detailRequest.request.withCredentials).toBe(true);
    detailRequest.flush(project);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Membres rattachés');
    expect(fixture.nativeElement.textContent).toContain('member@example.com');

    (
      fixture.nativeElement.querySelector('.detail-card .danger-button') as HTMLButtonElement
    ).click();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Confirmer la suppression de ce projet');

    (
      fixture.nativeElement.querySelector(
        '.delete-confirmation .danger-button',
      ) as HTMLButtonElement
    ).click();
    const deleteRequest = http.expectOne('/api/v1/projects/42');
    expect(deleteRequest.request.method).toBe('DELETE');
    deleteRequest.flush(null);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Le projet a été supprimé.');
  });

  it('lets a manager update an owned project without changing its manager', () => {
    setOrganizationRole('MANAGER');
    authService.authenticatedUser.set(createUser('MANAGER'));
    fixture = TestBed.createComponent(ProjectsComponent);
    fixture.detectChanges();

    const project = {
      id: '42',
      name: 'Projet alpha',
      manager: { id: '1', email: 'person@example.com', role: 'MANAGER' as const },
    };
    http.expectOne('/api/v1/projects').flush([project]);
    fixture.detectChanges();

    (fixture.nativeElement.querySelector('.project-open') as HTMLButtonElement).click();
    fixture.detectChanges();
    http.expectOne('/api/v1/projects/42').flush(project);
    fixture.detectChanges();

    (
      fixture.nativeElement.querySelector('.detail-card .secondary-button') as HTMLButtonElement
    ).click();
    fixture.detectChanges();
    const nameInput = fixture.nativeElement.querySelector('#project-name') as HTMLInputElement;
    nameInput.value = 'Projet renommé';
    nameInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('form') as HTMLFormElement).dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    );
    fixture.detectChanges();

    const updateRequest = http.expectOne('/api/v1/projects/42');
    expect(updateRequest.request.method).toBe('PATCH');
    expect(updateRequest.request.body).toEqual({ name: 'Projet renommé' });
    updateRequest.flush({ ...project, name: 'Projet renommé' });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Le projet a été modifié.');
  });

  it('rejects whitespace-only project names before sending a request', () => {
    setOrganizationRole('MANAGER');
    authService.authenticatedUser.set(createUser('MANAGER'));
    fixture = TestBed.createComponent(ProjectsComponent);
    fixture.detectChanges();
    http.expectOne('/api/v1/projects').flush([]);
    fixture.detectChanges();

    (
      fixture.nativeElement.querySelector('.page-heading .primary-button') as HTMLButtonElement
    ).click();
    fixture.detectChanges();
    const nameInput = fixture.nativeElement.querySelector('#project-name') as HTMLInputElement;
    nameInput.value = '     ';
    nameInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('form') as HTMLFormElement).dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    );
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Le nom du projet est obligatoire.');
    http.expectNone({ method: 'POST', url: '/api/v1/projects' });
  });

  function createUser(role: AuthUser['role']): AuthUser {
    return {
      id: '1',
      email: 'person@example.com',
      displayName: 'Person Example',
      emailVerified: true,
      role,
    };
  }

  function setOrganizationRole(role: OrganizationRole): void {
    activeOrganization.set({ id: '12', name: 'Acme', role });
  }
});

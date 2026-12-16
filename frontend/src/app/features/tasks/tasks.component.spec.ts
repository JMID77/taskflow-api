import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { Organization, OrganizationRole } from '../../core/organization.models';
import { OrganizationsService } from '../../core/organizations.service';
import { TasksComponent } from './tasks.component';

describe('TasksComponent', () => {
  let fixture: ComponentFixture<TasksComponent>;
  let http: HttpTestingController;
  const activeOrganization = signal<Organization | null>(null);

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [TasksComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        { provide: OrganizationsService, useValue: { activeOrganization } },
      ],
    });
    activeOrganization.set(null);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('creates a task with the selected project and member', () => {
    setOrganizationRole('OWNER');
    fixture = TestBed.createComponent(TasksComponent);
    fixture.detectChanges();

    const initialTasksRequest = http.expectOne('/api/v1/tasks');
    http.expectOne('/api/v1/projects').flush([
      {
        id: 21,
        name: 'Projet alpha',
        manager: { id: 4, email: 'manager@example.com', role: 'MANAGER' },
      },
    ]);
    http
      .expectOne('/api/v1/users')
      .flush([
        { id: 8, email: 'member@example.com', role: 'MEMBER', display_name: 'Membre Exemple' },
      ]);
    fixture.detectChanges();

    (
      fixture.nativeElement.querySelector('.page-heading .primary-button') as HTMLButtonElement
    ).click();
    fixture.detectChanges();

    setInputValue('#task-title', 'Préparer la revue');
    setSelectValue('#task-project', '21');
    setSelectValue('#task-assignee', '8');
    fixture.detectChanges();

    (fixture.nativeElement.querySelector('form') as HTMLFormElement).dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    );
    fixture.detectChanges();

    const request = http.expectOne('/api/v1/tasks');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      title: 'Préparer la revue',
      description: '',
      status: 'TODO',
      due_date: null,
      project_id: 21,
      owner_id: 8,
    });
    request.flush(taskResponse());
    fixture.detectChanges();

    initialTasksRequest.flush([]);
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('.detail-card .back-button') as HTMLButtonElement).click();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('La tâche a été créée.');
    expect(fixture.nativeElement.textContent).toContain('Préparer la revue');
  });

  it('lets a member update task progress without sending management fields', () => {
    setOrganizationRole('MEMBER');
    fixture = TestBed.createComponent(TasksComponent);
    fixture.detectChanges();

    http.expectOne('/api/v1/tasks').flush([taskResponse()]);
    http.expectNone('/api/v1/projects');
    http.expectNone('/api/v1/users');
    fixture.detectChanges();

    (fixture.nativeElement.querySelector('.task-open') as HTMLButtonElement).click();
    fixture.detectChanges();
    http.expectOne('/api/v1/tasks/31').flush(taskResponse());
    fixture.detectChanges();

    (
      fixture.nativeElement.querySelector('.detail-card .primary-button') as HTMLButtonElement
    ).click();
    fixture.detectChanges();
    setSelectValue('#task-status', 'IN_PROGRESS');
    fixture.detectChanges();
    (fixture.nativeElement.querySelector('form') as HTMLFormElement).dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    );
    fixture.detectChanges();

    const request = http.expectOne('/api/v1/tasks/31');
    expect(request.request.method).toBe('PATCH');
    expect(request.request.body).toEqual({
      description: 'Description existante',
      status: 'IN_PROGRESS',
      due_date: null,
    });
    request.flush({ ...taskResponse(), status: 'IN_PROGRESS' });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('La tâche a été mise à jour.');
  });

  function taskResponse() {
    return {
      id: 31,
      title: 'Préparer la revue',
      description: 'Description existante',
      status: 'TODO',
      due_date: null,
      owner: { id: 8, email: 'member@example.com', role: 'MEMBER' as const },
      project: {
        id: 21,
        name: 'Projet alpha',
        manager: { id: 4, email: 'manager@example.com', role: 'MANAGER' as const },
      },
    };
  }

  function setOrganizationRole(role: OrganizationRole): void {
    activeOrganization.set({ id: '12', name: 'Acme', role });
  }

  function setInputValue(selector: string, value: string): void {
    const input = fixture.nativeElement.querySelector(selector) as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event('input'));
  }

  function setSelectValue(selector: string, value: string): void {
    const select = fixture.nativeElement.querySelector(selector) as HTMLSelectElement;
    select.value = value;
    select.dispatchEvent(new Event('change'));
  }
});

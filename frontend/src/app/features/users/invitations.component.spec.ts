import { signal } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { Organization } from '../../core/organization.models';
import { OrganizationsService } from '../../core/organizations.service';
import { InvitationsComponent } from './invitations.component';

describe('InvitationsComponent', () => {
  let fixture: ComponentFixture<InvitationsComponent>;
  let http: HttpTestingController;
  const sentInvitations: Array<{ email: string; role: string }> = [];
  const activeOrganization = signal<Organization | null>(null);

  beforeEach(() => {
    sentInvitations.length = 0;
    activeOrganization.set({ id: '12', name: 'Acme', role: 'OWNER' });
    TestBed.configureTestingModule({
      imports: [InvitationsComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        {
          provide: OrganizationsService,
          useValue: {
            activeOrganization,
              inviteOrganizationMember: (email: string, role: string) => {
                sentInvitations.push({ email, role });
                return of({});
              },
          },
        },
      ],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('lets an owner invite a manager to the organization', () => {
    fixture = TestBed.createComponent(InvitationsComponent);
    fixture.detectChanges();
    http.expectOne('/api/v1/projects').flush([]);
    http.expectOne('/api/v1/users').flush([]);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const email = compiled.querySelector('#organization-invite-email') as HTMLInputElement;
    email.value = 'manager@example.com';
    email.dispatchEvent(new Event('input'));
    const form = compiled.querySelector('form') as HTMLFormElement;
    form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    fixture.detectChanges();

    fixture.detectChanges();

    expect(compiled.textContent).toContain('L’invitation a été envoyée à manager@example.com.');
    expect(sentInvitations).toEqual([{ email: 'manager@example.com', role: 'MANAGER' }]);
  });

  it('lets a manager invite an organization member and link them to an owned project', () => {
    activeOrganization.set({ id: '12', name: 'Acme', role: 'MANAGER' });
    fixture = TestBed.createComponent(InvitationsComponent);
    fixture.detectChanges();
    http.expectOne('/api/v1/projects').flush([{ id: '42', name: 'Projet alpha', manager: null }]);
    http.expectOne('/api/v1/users').flush([
      { id: '9', email: 'member@example.com', displayName: 'Member', role: 'MEMBER' },
    ]);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    const email = compiled.querySelector('#organization-invite-email') as HTMLInputElement;
    email.value = 'member@example.com';
    email.dispatchEvent(new Event('input'));
    (compiled.querySelector('form') as HTMLFormElement).dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    );
    fixture.detectChanges();

    expect(sentInvitations).toEqual([{ email: 'member@example.com', role: 'MEMBER' }]);

    const project = compiled.querySelector('#project-invite-project') as HTMLSelectElement;
    project.value = '42';
    project.dispatchEvent(new Event('change'));
    const member = compiled.querySelector('#project-member-user') as HTMLSelectElement;
    member.value = '9';
    member.dispatchEvent(new Event('change'));
    (compiled.querySelectorAll('form')[1] as HTMLFormElement).dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    );
    fixture.detectChanges();

    const request = http.expectOne('/api/v1/projects/42/members');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({ user_id: 9 });
    request.flush({ projectId: '42', userId: '9' });
    fixture.detectChanges();

    fixture.detectChanges();

    expect(compiled.textContent).toContain('Le membre a été rattaché au projet.');
  });
});

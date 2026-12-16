import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { AcceptInvitationComponent } from './accept-invitation.component';

describe('AcceptInvitationComponent', () => {
  let fixture: ComponentFixture<AcceptInvitationComponent>;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AcceptInvitationComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { queryParamMap: convertToParamMap({ token: 'invite-token' }) } },
        },
      ],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(AcceptInvitationComponent);
  });

  afterEach(() => http.verify());

  it('accepts an invitation for an existing account without asking for a password', () => {
    fixture.detectChanges();
    const request = http.expectOne('/api/v1/organizations/invitations/accept');
    expect(request.request.body).toEqual({ token: 'invite-token' });
    request.flush({
      email: 'manager@example.com',
      organizationId: '12',
      role: 'MANAGER',
      projectId: null,
    });
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Invitation acceptée');
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('manager@example.com');
  });

  it('asks a new invitee to set a password, then accepts the invitation', () => {
    fixture.detectChanges();
    http
      .expectOne('/api/v1/organizations/invitations/accept')
      .flush(
        { message: 'A password is required to create your account.' },
        { status: 400, statusText: 'Bad Request' },
      );
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Créez votre compte');
    const displayName = compiled.querySelector('#display-name') as HTMLInputElement;
    displayName.value = 'Jane Doe';
    displayName.dispatchEvent(new Event('input'));
    const password = compiled.querySelector('#invitation-password') as HTMLInputElement;
    password.value = 'a sufficiently long password';
    password.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    (compiled.querySelector('form') as HTMLFormElement).dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    );

    const acceptRequest = http.expectOne('/api/v1/organizations/invitations/accept');
    expect(acceptRequest.request.body).toEqual({
      token: 'invite-token',
      displayName: 'Jane Doe',
      password: 'a sufficiently long password',
    });
    acceptRequest.flush({
      email: 'jane@example.com',
      organizationId: '12',
      role: 'MANAGER',
      projectId: null,
    });
    fixture.detectChanges();

    expect(compiled.textContent).toContain('Invitation acceptée');
  });
});

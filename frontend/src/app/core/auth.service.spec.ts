import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AuthService);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  it('signs in with credentials and retains the returned user', () => {
    const user = {
      id: '42',
      email: 'person@example.com',
      displayName: 'Person Example',
      emailVerified: true,
      role: 'MEMBER' as const,
    };
    let responseEmail = '';

    service.signIn({ email: user.email, password: 'correct horse battery staple' }).subscribe({
      next: (response) => (responseEmail = response.email),
    });

    const request = http.expectOne('/api/v1/auth/sign-in');
    expect(request.request.method).toBe('POST');
    expect(request.request.withCredentials).toBe(true);
    expect(request.request.body).toEqual({
      email: user.email,
      password: 'correct horse battery staple',
    });
    request.flush(user);

    expect(responseEmail).toBe(user.email);
    expect(service.authenticatedUser()).toEqual(user);
  });

  it('creates an account without starting a session', () => {
    const user = {
      id: '42',
      email: 'person@example.com',
      displayName: 'Person Example',
      emailVerified: false,
      role: 'MEMBER' as const,
    };
    let responseEmail = '';

    service
      .signUp({
        email: user.email,
        password: 'a sufficiently long password',
        displayName: 'Person Example',
      })
      .subscribe({
        next: (response) => (responseEmail = response.email),
      });

    const request = http.expectOne('/api/v1/auth/sign-up');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      email: user.email,
      password: 'a sufficiently long password',
      displayName: 'Person Example',
    });
    request.flush(user, { status: 201, statusText: 'Created' });

    expect(responseEmail).toBe(user.email);
    expect(service.authenticatedUser()).toBeNull();
  });

  it('loads the current user using the session cookie', () => {
    const user = {
      id: '42',
      email: 'person@example.com',
      displayName: null,
      emailVerified: true,
      role: 'MEMBER' as const,
    };
    let responseEmail = '';

    service.currentUser().subscribe({
      next: (response) => (responseEmail = response.email),
    });

    const request = http.expectOne('/api/v1/me');
    expect(request.request.method).toBe('GET');
    expect(request.request.withCredentials).toBe(true);
    request.flush(user);

    expect(responseEmail).toBe(user.email);
    expect(service.authenticatedUser()).toEqual(user);
  });

  it('verifies an email with its single-use token', () => {
    service.verifyEmail('one-time-token').subscribe();

    const request = http.expectOne('/api/v1/auth/verify-email?token=one-time-token');
    expect(request.request.method).toBe('GET');
    request.flush({ message: 'Adresse email confirmée' });
  });

  it('requests verification and password-reset links', () => {
    service.resendVerification('person@example.com').subscribe();
    service.forgotPassword('person@example.com').subscribe();

    const verification = http.expectOne('/api/v1/auth/resend-verification');
    expect(verification.request.body).toEqual({ email: 'person@example.com' });
    verification.flush({ message: 'Verification request handled' });

    const reset = http.expectOne('/api/v1/auth/forgot-password');
    expect(reset.request.body).toEqual({ email: 'person@example.com' });
    reset.flush({ message: 'Password reset request handled' });
  });

  it('resets the password with its token', () => {
    service.resetPassword('reset-token', 'LongEnoughPassword!2026').subscribe();

    const request = http.expectOne('/api/v1/auth/reset-password');
    expect(request.request.body).toEqual({
      token: 'reset-token',
      password: 'LongEnoughPassword!2026',
    });
    request.flush({ message: 'Mot de passe modifié' });
  });

  it('accepts an invitation with optional account setup details', () => {
    service
      .acceptInvitation('invite-token', {
        displayName: 'Invited Person',
        password: 'a sufficiently long password',
      })
      .subscribe();

    const request = http.expectOne('/api/v1/organizations/invitations/accept');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      token: 'invite-token',
      displayName: 'Invited Person',
      password: 'a sufficiently long password',
    });
    expect(request.request.withCredentials).toBe(false);
    request.flush({
      email: 'person@example.com',
      organizationId: '12',
      role: 'MANAGER',
      projectId: null,
    });
  });

  it('signs out with the session cookie and clears the local user', () => {
    service.authenticatedUser.set({
      id: '42',
      email: 'person@example.com',
      displayName: null,
      emailVerified: true,
      role: 'MEMBER',
    });
    service.signOut().subscribe();

    const request = http.expectOne('/api/v1/auth/sign-out');
    expect(request.request.method).toBe('POST');
    expect(request.request.withCredentials).toBe(true);
    request.flush({ message: 'Signed out.' });

    expect(service.authenticatedUser()).toBeNull();
  });
});

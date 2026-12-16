import { Component } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthUser } from './auth.models';
import { AuthService } from './auth.service';
import { OrganizationsService } from './organizations.service';
import { AppShellComponent } from './app-shell.component';

@Component({ template: '' })
class LoginStub {}

describe('AppShellComponent', () => {
  let fixture: ComponentFixture<AppShellComponent>;
  let authService: AuthService;
  let organizationsService: OrganizationsService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [AppShellComponent],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([
          { path: 'login', component: LoginStub },
          { path: 'dashboard', component: LoginStub },
        ]),
      ],
    });
    authService = TestBed.inject(AuthService);
    organizationsService = TestBed.inject(OrganizationsService);
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(AppShellComponent);
  });

  afterEach(() => http.verify());

  it('shows the active organization role and project navigation for its owner', () => {
    const user: AuthUser = {
      id: '42',
      email: 'person@example.com',
      displayName: 'Person Example',
      emailVerified: true,
      role: 'MEMBER',
    };
    authService.authenticatedUser.set(user);
    fixture.detectChanges();
    http.expectOne('/api/v1/organizations').flush([
      { id: '42', name: 'Team member', role: 'MEMBER' },
      { id: '43', name: 'Team owner', role: 'OWNER' },
    ]);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Sélectionnez une organisation');
    const organizationSelect = compiled.querySelector(
      '#organization-setup-select',
    ) as HTMLSelectElement;
    organizationSelect.value = '43';
    organizationSelect.dispatchEvent(new Event('change'));
    fixture.detectChanges();

    expect(compiled.querySelector('.profile-name')?.textContent).toContain('Person Example');
    expect(compiled.querySelector('.profile-role')?.textContent).toContain('Propriétaire');
    expect(compiled.textContent).toContain('Invitations');
    expect(organizationsService.activeOrganization()?.id).toBe('43');
  });

  it('lets a new account create its first organization', () => {
    authService.authenticatedUser.set({
      id: '42',
      email: 'person@example.com',
      displayName: null,
      emailVerified: true,
      role: 'MEMBER',
    });
    fixture.detectChanges();
    http.expectOne('/api/v1/organizations').flush([]);
    fixture.detectChanges();

    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.textContent).toContain('Créez votre organisation');
    const nameInput = compiled.querySelector('#organization-name') as HTMLInputElement;
    nameInput.value = 'Acme Studio';
    nameInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    (compiled.querySelector('form') as HTMLFormElement).dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    );

    const createRequest = http.expectOne('/api/v1/organizations');
    expect(createRequest.request.method).toBe('POST');
    expect(createRequest.request.body).toEqual({ name: 'Acme Studio' });
    createRequest.flush({ id: '51', name: 'Acme Studio', role: 'OWNER' });
    fixture.detectChanges();

    expect(organizationsService.activeOrganization()?.id).toBe('51');
  });

  it('signs out from the shared header and clears the active profile', () => {
    authService.authenticatedUser.set({
      id: '42',
      email: 'person@example.com',
      displayName: null,
      emailVerified: true,
      role: 'MEMBER',
    });
    fixture.detectChanges();
    http.expectOne('/api/v1/organizations').flush([{ id: '42', name: 'Acme', role: 'MEMBER' }]);
    fixture.detectChanges();

    const button = fixture.nativeElement.querySelector('.sign-out-button') as HTMLButtonElement;
    button.click();

    const request = http.expectOne('/api/v1/auth/sign-out');
    expect(request.request.method).toBe('POST');
    request.flush({ message: 'Signed out.' });

    expect(authService.authenticatedUser()).toBeNull();
    expect(organizationsService.activeOrganizationId()).toBeNull();
  });
});
